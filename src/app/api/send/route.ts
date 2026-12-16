import { NextResponse } from 'next/server';

/**
 * Server-side proxy for "Send Request".
 *
 * The browser talks to this route (same origin, always JSON), and this route
 * talks to the API being tested. That keeps CORS out of the picture and stops a
 * redirect to an HTML login page from showing up as the response body.
 */

const ALLOWED_METHODS = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
] as const;

type AllowedMethod = (typeof ALLOWED_METHODS)[number];

const TIMEOUT_MS = 20_000;
/** Big responses are cut here; the UI shows plain text anyway. */
const MAX_BODY_CHARS = 1_000_000;

function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: code, message }, { status });
}

function blocksPrivateTargets(): boolean {
  return (
    process.env.NODE_ENV === 'production' &&
    process.env.ALLOW_PRIVATE_TARGETS !== '1'
  );
}

/** Deployed, this route must not become a way into the host's own network. */
function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host === '0.0.0.0' || host === '::1' || host === '::') return true;
  if (host === 'metadata.google.internal') return true;
  if (/^127\./.test(host)) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return true;
  if (/^f[cd][0-9a-f]{2}:/i.test(host)) return true; // fc00::/7
  if (/^fe80:/i.test(host)) return true;

  return false;
}

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail(400, 'INVALID_BODY', 'Send a JSON body with a url and a method.');
  }

  const input = (payload ?? {}) as {
    method?: unknown;
    url?: unknown;
    headers?: unknown;
    body?: unknown;
  };

  const method =
    typeof input.method === 'string' ? input.method.toUpperCase() : 'GET';
  if (!ALLOWED_METHODS.includes(method as AllowedMethod)) {
    return fail(400, 'INVALID_METHOD', `${method} is not a supported method.`);
  }

  const rawUrl = typeof input.url === 'string' ? input.url.trim() : '';
  if (!rawUrl) return fail(400, 'MISSING_URL', 'Enter a URL first.');

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return fail(400, 'INVALID_URL', 'Enter a complete http:// or https:// URL.');
  }

  if (target.protocol !== 'http:' && target.protocol !== 'https:') {
    return fail(400, 'INVALID_URL', 'Only http and https URLs are supported.');
  }

  if (blocksPrivateTargets() && isPrivateHost(target.hostname)) {
    return fail(
      400,
      'BLOCKED_TARGET',
      'Requests to private or local addresses are blocked on the deployed app.'
    );
  }

  const headers: Record<string, string> = {};
  if (input.headers && typeof input.headers === 'object') {
    for (const [key, value] of Object.entries(
      input.headers as Record<string, unknown>
    )) {
      if (key.trim() && typeof value === 'string') headers[key] = value;
    }
  }

  // These belong to the browser's request, not to the one we are making.
  for (const name of Object.keys(headers)) {
    const lower = name.toLowerCase();
    if (lower === 'host' || lower === 'content-length' || lower === 'connection') {
      delete headers[name];
    }
  }

  const canHaveBody =
    method !== 'GET' && method !== 'DELETE' && method !== 'HEAD';
  const bodyText =
    canHaveBody && typeof input.body === 'string' && input.body.length > 0
      ? input.body
      : undefined;

  if (bodyText && !Object.keys(headers).some((h) => h.toLowerCase() === 'content-type')) {
    headers['Content-Type'] = 'application/json';
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const started = Date.now();

  try {
    const upstream = await fetch(target.toString(), {
      method,
      headers,
      body: bodyText,
      redirect: 'follow',
      cache: 'no-store',
      signal: controller.signal,
    });

    const text = await upstream.text();
    const elapsedMs = Date.now() - started;
    const truncated = text.length > MAX_BODY_CHARS;

    return NextResponse.json({
      status: upstream.status,
      statusText: upstream.statusText,
      contentType: upstream.headers.get('content-type') ?? '',
      body: truncated
        ? `${text.slice(0, MAX_BODY_CHARS)}\n\n[truncated: ${text.length} characters]`
        : text,
      timeMs: elapsedMs,
    });
  } catch (error) {
    const aborted = controller.signal.aborted;
    const message =
      error instanceof Error ? error.message : 'The request failed.';

    return fail(
      502,
      aborted ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_FAILED',
      aborted
        ? `No response after ${Math.round(TIMEOUT_MS / 1000)}s. The host may be unreachable.`
        : message
    );
  } finally {
    clearTimeout(timer);
  }
}
