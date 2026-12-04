import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, TABS } from '@/lib/constants';

const PROTECTED_PREFIXES: readonly string[] = TABS.map((tab) => tab.href);

function isProtectedRoute(pathname: string): boolean {
  if (pathname === '/') {
    return true;
  }
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname, searchParams } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (isProtectedRoute(pathname) && !hasSession) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  if (pathname === '/login' && hasSession && searchParams.get('reason') !== 'expired') {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
