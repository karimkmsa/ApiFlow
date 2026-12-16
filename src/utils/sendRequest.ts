import { ApiResponseData, HttpMethod, KeyValueRow } from '@/types';

export interface ExecuteRequestInput {
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
}

/** Every request goes through our own server route, never straight to the API. */
const SEND_ENDPOINT = '/api/send';

/** What the proxy route answers with when the upstream call succeeded. */
interface ProxyReply {
  status: number;
  statusText: string;
  body: string;
  timeMs: number;
}

function isProxyReply(value: unknown): value is ProxyReply {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<ProxyReply>;
  return (
    typeof candidate.status === 'number' && typeof candidate.body === 'string'
  );
}

// Only ticked rows with a key are sent.
function activeRows(rows: KeyValueRow[]): KeyValueRow[] {
  return rows.filter((row) => row.enabled && row.key.trim() !== '');
}

function urlWithParams(rawUrl: string, params: KeyValueRow[]): string {
  const url = new URL(rawUrl.trim());
  for (const row of activeRows(params)) {
    url.searchParams.append(row.key.trim(), row.value);
  }
  return url.toString();
}

function headersObject(headers: KeyValueRow[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const row of activeRows(headers)) {
    result[row.key.trim()] = row.value;
  }
  return result;
}

function formatByteSize(text: string): string {
  const bytes = new TextEncoder().encode(text).length;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

// JSON is shown indented; anything else is shown exactly as it came back.
function prettyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

// A problem we caught before the API answered: status 0, the detail as JSON.
function failure(
  statusText: string,
  detail: Record<string, unknown>,
  timeMs = 0
): ApiResponseData {
  return {
    status: 0,
    statusText,
    timeMs,
    sizeLabel: '0 B',
    isError: true,
    body: JSON.stringify(detail, null, 2),
  };
}

export async function executeHttpRequest(
  input: ExecuteRequestInput
): Promise<ApiResponseData> {
  if (!input.url.trim()) {
    return failure('Missing URL', {
      error: 'Missing Request URL',
      message: 'Please enter a valid http:// or https:// URL first.',
    });
  }

  let finalUrl: string;
  try {
    finalUrl = urlWithParams(input.url, input.params);
  } catch {
    return failure('Invalid URL', {
      error: 'Invalid URL Format',
      message: 'Enter a complete URL starting with https:// or http://.',
    });
  }

  const canHaveBody = input.method !== 'GET' && input.method !== 'DELETE';
  const requestHeaders = headersObject(input.headers);
  const startTime = performance.now();

  let response: Response;
  try {
    response = await fetch(SEND_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: input.method,
        url: finalUrl,
        headers: requestHeaders,
        body: canHaveBody && input.body.trim() ? input.body : undefined,
      }),
    });
  } catch {
    // Only a failure between this browser and our own server lands here.
    return failure(
      'Network Error',
      {
        error: 'Could not reach /api/send',
        message:
          'The app server did not answer. Check that the dev server is running, then try again.',
      },
      Math.round(performance.now() - startTime)
    );
  }

  const rawText = await response.text();
  const elapsedMs = Math.round(performance.now() - startTime);

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    parsed = null;
  }

  if (!response.ok || !isProxyReply(parsed)) {
    const proxyMessage =
      parsed && typeof parsed === 'object' && 'message' in parsed
        ? String((parsed as { message?: unknown }).message ?? '')
        : '';

    return failure(
      'Proxy Error',
      {
        error: 'The /api/send proxy did not return a response',
        proxyStatus: response.status,
        message:
          proxyMessage ||
          `The proxy answered ${response.status} ${response.statusText}. Check the server logs.`,
      },
      elapsedMs
    );
  }

  return {
    status: parsed.status,
    statusText: `${parsed.status} ${parsed.statusText || ''}`.trim(),
    timeMs: parsed.timeMs || elapsedMs,
    sizeLabel: formatByteSize(parsed.body),
    isError: parsed.status >= 400,
    body: prettyJson(parsed.body) || '(Empty response body)',
  };
}
