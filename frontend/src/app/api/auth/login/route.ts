import { NextRequest, NextResponse } from 'next/server';
import type { LoginRequest, LoginResponse } from '@/types/contracts';
import {
  fetchBackend,
  getBackendApiUrl,
  setSessionCookie,
} from '@/lib/backend-proxy';

async function parseJsonSafe(response: Response): Promise<unknown> {
  try {
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let rawPayload: unknown;
  try {
    rawPayload = await request.json();
  } catch {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: 'Invalid JSON body' },
      { status: 400 },
    );
  }

  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    return NextResponse.json(
      { code: 'BAD_REQUEST', message: 'Invalid JSON payload' },
      { status: 400 },
    );
  }

  const payload = rawPayload as Partial<LoginRequest>;

  const upstreamResult = await fetchBackend(`${getBackendApiUrl()}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: payload.email,
      password: payload.password,
    }),
  });

  if (!upstreamResult.ok) {
    return upstreamResult.errorResponse;
  }

  const { response: upstream } = upstreamResult;
  const data = await parseJsonSafe(upstream);

  if (!upstream.ok) {
    return NextResponse.json(
      data ?? { message: upstream.statusText || 'Authentication failed' },
      { status: upstream.status },
    );
  }

  const loginData = data as Partial<LoginResponse> | null;
  if (!loginData?.accessToken || !loginData.user) {
    return NextResponse.json(
      { code: 'UPSTREAM_INVALID_RESPONSE', message: 'Invalid auth response from backend' },
      { status: 502 },
    );
  }

  const response = NextResponse.json(
    {
      user: loginData.user,
      expiresAt: loginData.expiresAt,
    },
    { status: 200 },
  );
  setSessionCookie(response, loginData.accessToken);
  return response;
}
