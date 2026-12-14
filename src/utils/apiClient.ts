import { ApiResponseData, HttpMethod, KeyValueRow } from '@/types';

export interface ExecuteRequestInput {
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body: string;
}

const SEND_PROXY_URL = process.env.NEXT_PUBLIC_SEND_PROXY_URL?.trim() || '';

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

export async function executeHttpRequest(
  input: ExecuteRequestInput
): Promise<ApiResponseData> {
  if (!input.url.trim()) {
    return {
      status: 0,
      statusText: 'Missing URL',
      timeMs: 0,
      sizeLabel: '0 B',
      isError: true,
      body: JSON.stringify(
        {
          error: 'Missing Request URL',
          message: 'Please enter a valid http:// or https:// URL first.',
        },
        null,
        2
      ),
    };
  }

  let finalUrl: string;
  try {
    finalUrl = buildUrlWithParams(input.url, input.params);
  } catch {
    return {
      status: 0,
      statusText: 'Invalid URL',
      timeMs: 0,
      sizeLabel: '0 B',
      isError: true,
      body: JSON.stringify(
        {
          error: 'Invalid URL Format',
          message: 'Enter a complete URL starting with https:// or http://.',
        },
        null,
        2
      ),
    };
  }

  const canHaveBody = input.method !== 'GET' && input.method !== 'DELETE';
  const requestHeaders = buildHeadersObject(input.headers);

  if (canHaveBody && input.body.trim() && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  const startTime = performance.now();

  try {
    // Frontend-only direct browser fetch (until NEXT_PUBLIC_SEND_PROXY_URL is set)
    const response = SEND_PROXY_URL
      ? await fetch(SEND_PROXY_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            method: input.method,
            url: finalUrl,
            headers: requestHeaders,
            body: canHaveBody ? input.body : undefined,
          }),
        })
      : await fetch(finalUrl, {
          method: input.method,
          headers: requestHeaders,
          body: canHaveBody && input.body.trim() ? input.body : undefined,
        });

    const rawText = await response.text();
    const elapsedMs = Math.round(performance.now() - startTime);

    let formattedBody = rawText;
    try {
      const parsedJson: unknown = JSON.parse(rawText);
      formattedBody = JSON.stringify(parsedJson, null, 2);
    } catch {
      // Keep plain text if response is not JSON
    }

    return {
      status: response.status,
      statusText: `${response.status} ${response.statusText || ''}`.trim(),
      timeMs: elapsedMs,
      sizeLabel: formatByteSize(rawText),
      isError: !response.ok,
      body: formattedBody || '(Empty response body)',
    };
  } catch (error) {
    const elapsedMs = Math.round(performance.now() - startTime);
    const message =
      error instanceof Error ? error.message : 'Failed to fetch';

    return {
      status: 0,
      statusText: 'CORS / Network Error',
      timeMs: elapsedMs,
      sizeLabel: '0 B',
      isError: true,
      body: JSON.stringify(
        {
          warning: 'Browser Request Blocked or Failed (CORS / Network)',
          reason: message,
          explanation:
            'Requests are sent directly from the browser using fetch() without a backend proxy. External APIs that block browser CORS or reject unauthenticated/invalid requests will fail here.',
        },
        null,
        2
      ),
    };
  }
}