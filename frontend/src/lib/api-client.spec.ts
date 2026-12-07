import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from './api-errors';
import { apiFetch, authFetch, setUnauthorizedHandler } from './api-client';

function createJsonResponse(body: unknown, status = 200, statusText = 'OK'): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('api-client', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    setUnauthorizedHandler(null);
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.unstubAllGlobals();
  });

  describe('apiFetch', () => {
    it('calls /api/backend/<path> with same-origin credentials, no-store cache, and parses JSON', async () => {
      fetchMock.mockResolvedValueOnce(createJsonResponse({ items: [{ id: '1' }] }));

      const result = await apiFetch<{ items: Array<{ id: string }> }>('/materials?q=aco');

      expect(result).toEqual({ items: [{ id: '1' }] });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('/api/backend/materials?q=aco');
      expect(init?.credentials).toBe('same-origin');
      expect(init?.cache).toBe('no-store');
    });

    it('serializes plain object body as JSON and sets Content-Type header', async () => {
      fetchMock.mockResolvedValueOnce(createJsonResponse({ id: 'mat-1' }, 201, 'Created'));

      const result = await apiFetch<{ id: string }>('materials', {
        method: 'POST',
        body: { name: 'Chapa 18', unit: 'kg' },
      });

      expect(result).toEqual({ id: 'mat-1' });
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('/api/backend/materials');
      expect(init?.method).toBe('POST');
      expect(init?.body).toBe(JSON.stringify({ name: 'Chapa 18', unit: 'kg' }));
      expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    });

    it('sets Content-Type application/json when body is a string and no Content-Type is provided', async () => {
      fetchMock.mockResolvedValueOnce(createJsonResponse({ ok: true }));

      await apiFetch('materials', {
        method: 'POST',
        body: JSON.stringify({ name: 'Tubo' }),
      });

      const [, init] = fetchMock.mock.calls[0];
      expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    });

    it('does not force Content-Type when body is FormData', async () => {
      fetchMock.mockResolvedValueOnce(createJsonResponse({ uploaded: true }));
      const formData = new FormData();
      formData.append('file', new Blob(['{}'], { type: 'application/json' }), 'backup.json');

      await apiFetch('backups/restore', {
        method: 'POST',
        body: formData,
      });

      const [, init] = fetchMock.mock.calls[0];
      expect(init?.body).toBe(formData);
      expect(new Headers(init?.headers).get('content-type')).toBeNull();
    });

    it('returns undefined for 204 No Content responses', async () => {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 204, statusText: 'No Content' }));

      const result = await apiFetch<void>('materials/123', { method: 'DELETE' });

      expect(result).toBeUndefined();
    });

    it('throws ApiClientError with status, message, and code from JSON error payload', async () => {
      fetchMock.mockResolvedValueOnce(
        createJsonResponse(
          {
            statusCode: 409,
            code: 'MATERIAL_HAS_MOVEMENTS',
            message: 'Material cannot be deleted because it has movements.',
          },
          409,
          'Conflict',
        ),
      );

      await expect(apiFetch('materials/1', { method: 'DELETE' })).rejects.toMatchObject({
        name: 'ApiClientError',
        status: 409,
        code: 'MATERIAL_HAS_MOVEMENTS',
        message: 'Material cannot be deleted because it has movements.',
      });
    });

    it('joins array messages from NestJS validation errors into a single string', async () => {
      fetchMock.mockResolvedValueOnce(
        createJsonResponse(
          {
            statusCode: 400,
            code: 'BAD_REQUEST',
            message: ['name should not be empty', 'minStock must not be less than 0'],
          },
          400,
          'Bad Request',
        ),
      );

      let caught: unknown;
      try {
        await apiFetch('materials', { method: 'POST', body: {} });
      } catch (err) {
        caught = err;
      }

      expect(caught).toBeInstanceOf(ApiClientError);
      expect((caught as ApiClientError).status).toBe(400);
      expect((caught as ApiClientError).code).toBe('BAD_REQUEST');
      expect((caught as ApiClientError).message).toBe(
        'name should not be empty, minStock must not be less than 0',
      );
    });

    it('handles non-JSON error responses gracefully', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response('Bad Gateway', {
          status: 502,
          statusText: 'Bad Gateway',
          headers: { 'Content-Type': 'text/plain' },
        }),
      );

      await expect(apiFetch('materials')).rejects.toMatchObject({
        name: 'ApiClientError',
        status: 502,
        code: undefined,
      });
    });

    it('invokes unauthorizedHandler on HTTP 401 and throws ApiClientError', async () => {
      const onUnauthorized = vi.fn();
      setUnauthorizedHandler(onUnauthorized);
      fetchMock.mockResolvedValueOnce(
        createJsonResponse(
          { code: 'SESSION_EXPIRED', message: 'Session expired' },
          401,
          'Unauthorized',
        ),
      );

      await expect(apiFetch('materials')).rejects.toMatchObject({
        name: 'ApiClientError',
        status: 401,
        code: 'SESSION_EXPIRED',
      });
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });
  });

  describe('authFetch', () => {
    it('calls /api/auth/<path> and serializes JSON body', async () => {
      fetchMock.mockResolvedValueOnce(
        createJsonResponse({
          user: { id: 'u1', name: 'Admin', email: 'admin@example.com' },
          expiresAt: '2026-12-04T03:00:00.000Z',
        }),
      );

      const result = await authFetch<{ user: { id: string }; expiresAt: string }>('login', {
        method: 'POST',
        body: { email: 'admin@example.com', password: 'secret' },
      });

      expect(result.user.id).toBe('u1');
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('/api/auth/login');
      expect(init?.credentials).toBe('same-origin');
      expect(init?.cache).toBe('no-store');
      expect(init?.body).toBe(JSON.stringify({ email: 'admin@example.com', password: 'secret' }));
    });

    it('does NOT invoke unauthorizedHandler on HTTP 401 by default', async () => {
      const onUnauthorized = vi.fn();
      setUnauthorizedHandler(onUnauthorized);
      fetchMock.mockResolvedValueOnce(
        createJsonResponse(
          { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
          401,
          'Unauthorized',
        ),
      );

      await expect(
        authFetch('login', { method: 'POST', body: { email: 'a@b.com', password: 'wrong' } }),
      ).rejects.toMatchObject({
        name: 'ApiClientError',
        status: 401,
        code: 'INVALID_CREDENTIALS',
      });
      expect(onUnauthorized).not.toHaveBeenCalled();
    });

    it('invokes unauthorizedHandler on HTTP 401 when notifyUnauthorized is true', async () => {
      const onUnauthorized = vi.fn();
      setUnauthorizedHandler(onUnauthorized);
      fetchMock.mockResolvedValueOnce(
        createJsonResponse(
          { code: 'SESSION_EXPIRED', message: 'Session expired' },
          401,
          'Unauthorized',
        ),
      );

      await expect(authFetch('me', undefined, true)).rejects.toMatchObject({
        name: 'ApiClientError',
        status: 401,
        code: 'SESSION_EXPIRED',
      });
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });
  });
});
