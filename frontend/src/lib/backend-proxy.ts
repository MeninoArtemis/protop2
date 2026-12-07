import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from './constants';

const DEFAULT_BACKEND_API_URL = 'http://localhost:3001/api/v1';
const UNSAFE_SEGMENT_PATTERN = /[\/\\?#\u0000-\u001f\u007f]/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;

export function getBackendApiUrl(): string {
  const raw = process.env.BACKEND_API_URL || DEFAULT_BACKEND_API_URL;
  return raw.replace(/\/+$/, '');
}

export function buildSafeBackendUrl(segments: string[], search = ''): string | null {
  if (!Array.isArray(segments) || segments.length === 0) {
    return null;
  }

  const encodedSegments: string[] = [];
  for (const segment of segments) {
    if (
      typeof segment !== 'string' ||
      segment.length === 0 ||
      segment === '.' ||
      segment === '..' ||
      UNSAFE_SEGMENT_PATTERN.test(segment)
    ) {
      return null;
    }
    encodedSegments.push(encodeURIComponent(segment));
  }

  if (typeof search !== 'string' || CONTROL_CHAR_PATTERN.test(search)) {
    return null;
  }
  if (search.length > 0 && !search.startsWith('?')) {
    return null;
  }

  try {
    const baseUrl = new URL(getBackendApiUrl());
    const basePathname = baseUrl.pathname.replace(/\/+$/, '');
    const resolved = new URL(`${basePathname}/${encodedSegments.join('/')}${search}`, baseUrl);

    if (resolved.origin !== baseUrl.origin) {
      return null;
    }
    if (!resolved.pathname.startsWith(`${basePathname}/`)) {
      return null;
    }

    return resolved.toString();
  } catch {
    return null;
  }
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
  const timeoutSignal =
    init?.signal ??
    (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(30_000)
      : undefined);

  try {
    const response = await fetch(url, {
      cache: 'no-store',
      ...init,
      ...(timeoutSignal ? { signal: timeoutSignal } : {}),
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
