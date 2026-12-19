// The JSON API helper: token in, JSON out, ApiError when the server refuses.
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

// Stores and forms show this text, so a non-Error falls back to their sentence.
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

// A 401 means the saved token is no longer good.
export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

type AuthFetchInit = Omit<RequestInit, 'body'> & { body?: unknown };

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
