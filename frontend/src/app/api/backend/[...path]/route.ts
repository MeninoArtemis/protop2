import { NextRequest, NextResponse } from 'next/server';
import {
  buildSafeBackendUrl,
  clearSessionCookie,
  createSessionExpiredResponse,
  fetchBackend,
  getSessionToken,
} from '@/lib/backend-proxy';

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

async function proxyRequest(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const token = await getSessionToken();
  if (!token) {
    return createSessionExpiredResponse(false);
  }

  const { path } = await context.params;
  const targetUrl = buildSafeBackendUrl(path, request.nextUrl.search);
  if (!targetUrl) {
    return NextResponse.json(
      { code: 'INVALID_PATH', message: 'Invalid backend path' },
      { status: 400 },
    );
  }

  const headers = new Headers();
  headers.set('Authorization', `Bearer ${token}`);

  const contentType = request.headers.get('content-type');
  if (contentType) {
    headers.set('Content-Type', contentType);
  }
  const accept = request.headers.get('accept');
  if (accept) {
    headers.set('Accept', accept);
  }

  let body: ArrayBuffer | undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const buffer = await request.arrayBuffer();
    if (buffer.byteLength > 0) {
      body = buffer;
    }
  }

  const upstreamResult = await fetchBackend(targetUrl, {
    method: request.method,
    headers,
    body,
  });

  if (!upstreamResult.ok) {
    return upstreamResult.errorResponse;
  }

  const { response: upstream } = upstreamResult;

  if (upstream.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const responseHeaders = new Headers();
  const upstreamContentType = upstream.headers.get('content-type');
  if (upstreamContentType) {
    responseHeaders.set('Content-Type', upstreamContentType);
  }
  const upstreamContentDisposition = upstream.headers.get('content-disposition');
  if (upstreamContentDisposition) {
    responseHeaders.set('Content-Disposition', upstreamContentDisposition);
  }

  const payload = await upstream.arrayBuffer();
  const response = new NextResponse(payload, {
    status: upstream.status,
    headers: responseHeaders,
  });

  if (upstream.status === 401) {
    clearSessionCookie(response);
  }

  return response;
}

export async function GET(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxyRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxyRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxyRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  return proxyRequest(request, context);
}
