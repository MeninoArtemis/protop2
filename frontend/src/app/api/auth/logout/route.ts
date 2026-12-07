import { NextResponse } from 'next/server';
import {
  clearSessionCookie,
  fetchBackend,
  getBackendApiUrl,
  getSessionToken,
} from '@/lib/backend-proxy';

export async function POST(): Promise<NextResponse> {
  const token = await getSessionToken();

  if (token) {
    await fetchBackend(`${getBackendApiUrl()}/auth/logout`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  const response = NextResponse.json({ loggedOut: true }, { status: 200 });
  clearSessionCookie(response);
  return response;
}
