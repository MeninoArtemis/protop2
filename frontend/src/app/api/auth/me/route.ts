import { NextResponse } from 'next/server';
import {
  clearSessionCookie,
  createSessionExpiredResponse,
  fetchBackend,
  getBackendApiUrl,
  getSessionToken,
} from '@/lib/backend-proxy';

async function parseJsonSafe(response: Response): Promise<unknown> {
  try {
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

export async function GET(): Promise<NextResponse> {
  const token = await getSessionToken();
  if (!token) {
    return createSessionExpiredResponse(false);
  }

  const upstreamResult = await fetchBackend(`${getBackendApiUrl()}/auth/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!upstreamResult.ok) {
    return upstreamResult.errorResponse;
  }

  const { response: upstream } = upstreamResult;
  const data = await parseJsonSafe(upstream);

  if (upstream.status === 401) {
    const response = NextResponse.json(
      data ?? { code: 'SESSION_EXPIRED', message: 'Session expired' },
      { status: 401 },
    );
    clearSessionCookie(response);
    return response;
  }

  return NextResponse.json(
    data ?? { message: upstream.statusText || 'Unexpected response' },
    { status: upstream.status },
  );
}
