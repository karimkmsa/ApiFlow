import { z } from 'zod';
import { fail, ok, readJson } from '@/lib/http';

// Server-side proxy: the browser cannot call most third-party APIs directly (CORS),
// and it must never be the thing that decides where a request goes.
const SendBody = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  url: z.string().trim().min(1, 'A URL is required.'),
  headers: z.record(z.string(), z.string()).default({}),
  body: z.string().optional(),
});

export async function POST(request: Request) {
  const parsed = SendBody.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(
      400,
      'INVALID_BODY',
      parsed.error.issues[0]?.message ?? 'Invalid input.'
    );
  }

  const { method, url, headers, body } = parsed.data;

  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return fail(400, 'INVALID_URL', 'That is not a complete http(s) URL.');
  }
  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return fail(400, 'INVALID_URL', 'Only http and https are supported.');
  }

  const canHaveBody = method !== 'GET' && method !== 'DELETE';
  const started = Date.now();

  try {
    const upstream = await fetch(target, {
      method,
      headers,
      body: canHaveBody && body ? body : undefined,
      redirect: 'follow',
      signal: AbortSignal.timeout(20_000),
    });

    const text = await upstream.text();

    return ok({
      status: upstream.status,
      statusText: upstream.statusText,
      timeMs: Date.now() - started,
      headers: Object.fromEntries(upstream.headers.entries()),
      body: text,
    });
  }  catch (error) {
    const cause = (error as { cause?: { code?: string; message?: string } }).cause;
    const detail = cause?.code || cause?.message || '';
    const message = error instanceof Error
      ? `${error.message}${detail ? ' - ' + detail : ''}`
      : 'Request failed.';
    return fail(502, 'UPSTREAM_FAILED', message);
  }

}
