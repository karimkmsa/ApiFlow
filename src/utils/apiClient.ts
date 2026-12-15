import { ApiResponseData, HttpMethod, KeyValueRow } from '@/types';

export interface ExecuteRequestInput {
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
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

type ProxyOk = {
  status: number;
  statusText: string;
  timeMs: number;
  body: string;
};

type ProxyError = { error: string; message: string };

function errorResult(
  statusText: string,
  error: string,
  message: string,
  timeMs = 0
): ApiResponseData {
  return {
    status: 0,
    statusText,
    timeMs,
    sizeLabel: '0 B',
    isError: true,
    body: JSON.stringify({ error, message }, null, 2),
  };
}

export async function executeHttpRequest(
  input: ExecuteRequestInput
): Promise<ApiResponseData> {
  if (!input.url.trim()) {
    return errorResult(
      'Missing URL',
      'Missing Request URL',
      'Please enter a valid http:// or https:// URL first.'
    );
  }

  let finalUrl: string;
  try {
    finalUrl = buildUrlWithParams(input.url, input.params);
  } catch {
    return errorResult(
      'Invalid URL',
      'Invalid URL Format',
      'Enter a complete URL starting with https:// or http://.'
    );
  }

  const canHaveBody = input.method !== 'GET' && input.method !== 'DELETE';
  const requestHeaders = buildHeadersObject(input.headers);

  if (canHaveBody && input.body.trim() && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const startTime = performance.now();

  try {
    // Always goes through our own server. The browser cannot reach most APIs
    // directly because of CORS, and this keeps the destination unambiguous.
    const proxy = await fetch('/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: input.method,
        url: finalUrl,
        headers: requestHeaders,
        body: canHaveBody && input.body.trim() ? input.body : undefined,
      }),
    });

    const payload = (await proxy.json().catch(() => null)) as
      | ProxyOk
      | ProxyError
      | null;

    const elapsed = Math.round(performance.now() - startTime);

    if (!proxy.ok || !payload || 'error' in payload) {
      const message =
        payload && 'message' in payload
          ? payload.message
          : 'The request could not be completed.';
      return errorResult('Request Failed', 'Request Failed', message, elapsed);
    }

    let formattedBody = payload.body;
    try {
      formattedBody = JSON.stringify(JSON.parse(payload.body), null, 2);
    } catch {
      // Not JSON: show it as it came back.
    }

    return {
      status: payload.status,
      statusText: `${payload.status} ${payload.statusText || ''}`.trim(),
      timeMs: payload.timeMs,
      sizeLabel: formatByteSize(payload.body),
      isError: payload.status < 200 || payload.status >= 300,
      body: formattedBody || '(Empty response body)',
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch';
    return errorResult(
      'Network Error',
      'Network Error',
      message,
      Math.round(performance.now() - startTime)
    );
  }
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
