import { NextResponse } from 'next/server';

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(status: number, code: string, message: string) {
  return NextResponse.json({ error: code, message }, { status });
}

export function unauthorized() {
  return fail(401, 'UNAUTHORIZED', 'You must be logged in.');
}

export function notFound(what = 'Resource') {
  return fail(404, 'NOT_FOUND', `${what} not found.`);
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: number }).code === 11000
  );
}