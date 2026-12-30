import { NextResponse } from 'next/server';

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function fail(status: number, message: string): never {
  throw new HttpError(status, message);
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function handleRouteError(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  console.error('API error:', error instanceof Error ? error.name : 'UnknownError');
  return NextResponse.json(
    { error: 'Server error. Please try again.' },
    { status: 500, headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function readJsonObject(req: Request, maxBytes = 12 * 1024 * 1024): Promise<Record<string, any>> {
  const contentType = req.headers.get('content-type') || '';
  if (!contentType.startsWith('application/json')) {
    fail(415, 'Expected JSON request.');
  }
  const text = await req.text();
  if (text.length > maxBytes) fail(413, 'Request is too large.');
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error();
    return parsed as Record<string, any>;
  } catch {
    fail(400, 'Invalid JSON.');
  }
}

export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get('origin');
  const fetchSite = req.headers.get('sec-fetch-site');
  if (!origin && fetchSite === 'same-origin') return;
  if (!origin) return; // Non-browser API callers in server tests
  const expected = new URL(req.url).origin;
  if (origin !== expected) fail(403, 'Invalid request origin.');
}
