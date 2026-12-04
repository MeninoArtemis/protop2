import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from './constants';

const DEFAULT_BACKEND_API_URL = 'http://localhost:3001/api/v1';

export function getBackendApiUrl(): string {
  const raw = process.env.BACKEND_API_URL || DEFAULT_BACKEND_API_URL;
  return raw.replace(/\/+$/, '');
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export async function getSessionToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value;
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    ...getSessionCookieOptions(),
    maxAge: 0,
  });
}

export function createSessionExpiredResponse(clearCookie = false): NextResponse {
  const response = NextResponse.json(
    { code: 'SESSION_EXPIRED', message: 'Session expired' },
    { status: 401 },
  );
  if (clearCookie) {
    clearSessionCookie(response);
  }
  return response;
}

export type UpstreamFetchResult =
  | { ok: true; response: Response }
  | { ok: false; errorResponse: NextResponse };

export async function fetchBackend(
  url: string,
  init?: RequestInit,
): Promise<UpstreamFetchResult> {
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      ...init,
    });
    return { ok: true, response };
  } catch {
    return {
      ok: false,
      errorResponse: NextResponse.json(
        { code: 'UPSTREAM_UNREACHABLE', message: 'Backend unreachable' },
        { status: 502 },
      ),
    };
  }
}
