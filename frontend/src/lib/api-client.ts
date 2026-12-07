import type { ApiErrorBody } from '@/types/contracts';
import { ApiClientError } from './api-errors';

export type UnauthorizedHandler = () => void;

export type ApiRequestInit = Omit<RequestInit, 'body'> & {
  body?: unknown;
};

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

function isRawBody(body: unknown): body is BodyInit {
  if (typeof FormData !== 'undefined' && body instanceof FormData) return true;
  if (typeof Blob !== 'undefined' && body instanceof Blob) return true;
  if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) return true;
  if (typeof ArrayBuffer !== 'undefined' && body instanceof ArrayBuffer) return true;
  if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView(body)) return true;
  if (typeof ReadableStream !== 'undefined' && body instanceof ReadableStream) return true;
  return false;
}

function normalizeErrorMessage(body: ApiErrorBody | null, fallback: string): string {
  if (!body || body.message === undefined) {
    return fallback;
  }
  if (Array.isArray(body.message)) {
    const joined = body.message.filter((item) => typeof item === 'string' && item.length > 0).join(', ');
    return joined || fallback;
  }
  if (typeof body.message === 'string' && body.message.length > 0) {
    return body.message;
  }
  return fallback;
}

async function parseErrorBody(response: Response): Promise<ApiErrorBody | null> {
  try {
    const text = await response.text();
    if (!text) return null;
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === 'object') {
      return parsed as ApiErrorBody;
    }
    return null;
  } catch {
    return null;
  }
}

async function requestJson<T>(
  url: string,
  init: ApiRequestInit | undefined,
  notifyUnauthorized: boolean,
): Promise<T> {
  const headers = new Headers(init?.headers);
  let serializedBody: BodyInit | undefined;

  if (init?.body !== undefined && init?.body !== null) {
    if (typeof init.body === 'string') {
      serializedBody = init.body;
      if (!headers.has('content-type')) {
        headers.set('content-type', 'application/json');
      }
    } else if (isRawBody(init.body)) {
      serializedBody = init.body;
    } else {
      serializedBody = JSON.stringify(init.body);
      if (!headers.has('content-type')) {
        headers.set('content-type', 'application/json');
      }
    }
  }

  const response = await fetch(url, {
    ...init,
    headers,
    body: serializedBody,
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (!response.ok) {
    const errorBody = await parseErrorBody(response);
    const code = typeof errorBody?.code === 'string' ? errorBody.code : undefined;
    const fallbackMessage = response.statusText || `HTTP ${response.status}`;
    const message = normalizeErrorMessage(errorBody, fallbackMessage);

    if (response.status === 401 && notifyUnauthorized) {
      unauthorizedHandler?.();
    }

    throw new ApiClientError(response.status, message, code);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export function apiFetch<T>(path: string, init?: ApiRequestInit): Promise<T> {
  const cleanPath = path.replace(/^\/+/, '');
  return requestJson<T>(`/api/backend/${cleanPath}`, init, true);
}

export function authFetch<T>(
  path: string,
  init?: ApiRequestInit,
  notifyUnauthorized = false,
): Promise<T> {
  const cleanPath = path.replace(/^\/+/, '');
  return requestJson<T>(`/api/auth/${cleanPath}`, init, notifyUnauthorized);
}
