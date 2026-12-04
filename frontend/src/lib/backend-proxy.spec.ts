import { afterEach, describe, expect, it } from 'vitest';
import { buildSafeBackendUrl } from './backend-proxy';

describe('buildSafeBackendUrl', () => {
  const originalBackendUrl = process.env.BACKEND_API_URL;

  afterEach(() => {
    if (originalBackendUrl === undefined) {
      delete process.env.BACKEND_API_URL;
    } else {
      process.env.BACKEND_API_URL = originalBackendUrl;
    }
  });

  it('builds a valid nested URL with query string using default base URL', () => {
    delete process.env.BACKEND_API_URL;

    expect(buildSafeBackendUrl(['materials', 'mat-1', 'movements'], '?page=2&limit=20')).toBe(
      'http://localhost:3001/api/v1/materials/mat-1/movements?page=2&limit=20',
    );
  });

  it('builds a valid URL without query string and strips trailing slashes from BACKEND_API_URL', () => {
    process.env.BACKEND_API_URL = 'https://api.example.com/v2///';

    expect(buildSafeBackendUrl(['orders', 'ord-42'], '')).toBe(
      'https://api.example.com/v2/orders/ord-42',
    );
  });

  it('supports BACKEND_API_URL with root pathname', () => {
    process.env.BACKEND_API_URL = 'http://localhost:3001';

    expect(buildSafeBackendUrl(['health'], '')).toBe('http://localhost:3001/health');
  });

  it('encodes special characters inside path segments', () => {
    delete process.env.BACKEND_API_URL;

    expect(buildSafeBackendUrl(['materials', 'chapa 18', '100%'], '')).toBe(
      'http://localhost:3001/api/v1/materials/chapa%2018/100%25',
    );
  });

  it('rejects empty segments array and empty segment strings', () => {
    expect(buildSafeBackendUrl([], '')).toBeNull();
    expect(buildSafeBackendUrl([''], '')).toBeNull();
    expect(buildSafeBackendUrl(['materials', '', '1'], '')).toBeNull();
  });

  it('rejects dot and double-dot path traversal segments', () => {
    expect(buildSafeBackendUrl(['.'], '')).toBeNull();
    expect(buildSafeBackendUrl(['..'], '')).toBeNull();
    expect(buildSafeBackendUrl(['materials', '..', 'auth'], '')).toBeNull();
    expect(buildSafeBackendUrl(['materials', '.', 'items'], '')).toBeNull();
  });

  it('rejects segments containing embedded /, \\, ?, or #', () => {
    expect(buildSafeBackendUrl(['materials/1'], '')).toBeNull();
    expect(buildSafeBackendUrl(['materials\\1'], '')).toBeNull();
    expect(buildSafeBackendUrl(['materials?admin=true'], '')).toBeNull();
    expect(buildSafeBackendUrl(['materials#fragment'], '')).toBeNull();
  });

  it('rejects segments containing ASCII control characters', () => {
    expect(buildSafeBackendUrl(['mat\u0000erial'], '')).toBeNull();
    expect(buildSafeBackendUrl(['mat\nerial'], '')).toBeNull();
    expect(buildSafeBackendUrl(['mat\rerial'], '')).toBeNull();
    expect(buildSafeBackendUrl(['mat\u001ferial'], '')).toBeNull();
    expect(buildSafeBackendUrl(['mat\u007ferial'], '')).toBeNull();
  });

  it('rejects malformed search strings', () => {
    expect(buildSafeBackendUrl(['materials'], 'page=1')).toBeNull();
    expect(buildSafeBackendUrl(['materials'], '?q=a\nb')).toBeNull();
  });
});
