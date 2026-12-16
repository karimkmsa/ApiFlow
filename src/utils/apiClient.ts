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

interface ProxyResult {
  status: number;
  statusText: string;
  body: string;
  timeMs: number;
}

function isProxyResult(value: unknown): value is ProxyResult {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<ProxyResult>;
  return typeof candidate.status === 'number' && typeof candidate.body === 'string';
}

function buildUrlWithParams(rawUrl: string, params: KeyValueRow[]): string {
  const parsedUrl = new URL(rawUrl.trim());
  params
    .filter((row) => row.enabled && row.key.trim() !== '')
    .forEach((row) => {
      parsedUrl.searchParams.append(row.key.trim(), row.value);
    });
  return parsedUrl.toString();
}

function buildHeadersObject(headers: KeyValueRow[]): Record<string, string> {
  const result: Record<string, string> = {};
  headers
    .filter((row) => row.enabled && row.key.trim() !== '')
    .forEach((row) => {
      result[row.key.trim()] = row.value;
    });
  return result;
}

function formatByteSize(text: string): string {
  const bytes = new TextEncoder().encode(text).length;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function problem(
  status: number,
  statusText: string,
  timeMs: number,
  payload: Record<string, unknown>
): ApiResponseData {
  return {
    status,
    statusText,
    timeMs,
    sizeLabel: '0 B',
    isError: true,
    body: JSON.stringify(payload, null, 2),
  };
}

export async function executeHttpRequest(
  input: ExecuteRequestInput
): Promise<ApiResponseData> {
  if (!input.url.trim()) {
    return problem(0, 'Missing URL', 0, {
      error: 'Missing Request URL',
      message: 'Please enter a valid http:// or https:// URL first.',
    });
  }

  let finalUrl: string;
  try {
    finalUrl = buildUrlWithParams(input.url, input.params);
  } catch {
    return problem(0, 'Invalid URL', 0, {
      error: 'Invalid URL Format',
      message: 'Enter a complete URL starting with https:// or http://.',
    });
  }

  const canHaveBody = input.method !== 'GET' && input.method !== 'DELETE';
  const requestHeaders = buildHeadersObject(input.headers);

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
    return problem(0, 'Network Error', Math.round(performance.now() - startTime), {
      error: 'Could not reach /api/send',
      message:
        'The app server did not answer. Check that the dev server is running, then try again.',
    });
  }

  const rawText = await response.text();
  const elapsedMs = Math.round(performance.now() - startTime);

  let parsed: unknown = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    parsed = null;
  }

  if (!response.ok || !isProxyResult(parsed)) {
    const message =
      parsed && typeof parsed === 'object' && 'message' in parsed
        ? String((parsed as { message?: unknown }).message ?? '')
        : '';

    return problem(0, 'Proxy Error', elapsedMs, {
      error: 'The /api/send proxy did not return a response',
      proxyStatus: response.status,
      message:
        message ||
        `The proxy answered ${response.status} ${response.statusText}. Check the server logs.`,
    });
  }

  let formattedBody = parsed.body;
  try {
    const parsedJson: unknown = JSON.parse(parsed.body);
    formattedBody = JSON.stringify(parsedJson, null, 2);
  } catch {
    // Not JSON: keep the text as it arrived.
  }

  return {
    status: parsed.status,
    statusText: `${parsed.status} ${parsed.statusText || ''}`.trim(),
    timeMs: parsed.timeMs || elapsedMs,
    sizeLabel: formatByteSize(parsed.body),
    isError: parsed.status >= 400,
    body: formattedBody || '(Empty response body)',
  };
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

type AuthFetchInit = Omit<RequestInit, 'body'> & { body?: unknown };

// Every call to /api goes through here: token in, JSON out, ApiError on failure.
export async function authFetch<T>(
  path: string,
  token: string | null,
  init: AuthFetchInit = {}
): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let body: BodyInit | undefined;
  if (init.body !== undefined) {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(init.body);
  }

  const response = await fetch(path, { ...init, headers, body });

  const raw = await response.text();
  let data: unknown = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const payload = (data ?? {}) as { error?: string; message?: string };
    throw new ApiError(
      response.status,
      payload.error ?? 'REQUEST_FAILED',
      payload.message ?? 'Something went wrong. Try again.'
    );
  }

  return data as T;
}
