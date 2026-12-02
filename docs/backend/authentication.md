# Authentication & Strict 1-Hour Session Guide

## 1. Security Model

- **Global protection by default:** `JwtAuthGuard` is registered globally via `APP_GUARD`. Every endpoint under `/api/v1` requires a valid `Authorization: Bearer <token>` header unless explicitly decorated with `@Public()`.
- **Public endpoints:** Only `GET /api/v1/health` and `POST /api/v1/auth/login`.
- **Password hashing:** `bcrypt` with `12` salt rounds. `passwordHash` is never returned by any endpoint.
- **Database-backed sessions (`user_sessions`):** Every login creates a session row with `expiresAt = now + 3600s` (configurable via `SESSION_TTL_SECONDS`). There is **no silent token refresh**.

---

## 2. Authentication Flow

### 2.1 Login (`POST /api/v1/auth/login`)
Request:
```json
{
  "email": "admin@factory.local",
  "password": "ChangeMe123!"
}
```

Response (`200 OK`):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresAt": "2026-12-01T22:00:00.000Z",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Factory Admin",
    "email": "admin@factory.local"
  }
}
```

If email is not found, user is inactive (`isActive === false`), or password does not match, the API returns `401 Unauthorized` with code `INVALID_CREDENTIALS`.

### 2.2 Authenticated Requests
Send the JWT in the `Authorization` header on every request:
```http
Authorization: Bearer <accessToken>
```

On every request, `JwtAuthGuard`:
1. Verifies the JWT signature (`HS256`) and `exp` claim.
2. Loads the session by `payload.sid` from `user_sessions` along with its `user`.
3. Rejects with `401 SESSION_EXPIRED` (or `401 UNAUTHORIZED`) if:
   - The session does not exist;
   - `session.revokedAt !== null`;
   - `session.expiresAt <= now()`;
   - `session.user.isActive === false`.

### 2.3 Inspect Active Session (`GET /api/v1/auth/me`)
Response (`200 OK`):
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Factory Admin",
    "email": "admin@factory.local"
  },
  "expiresAt": "2026-12-01T22:00:00.000Z"
}
```

### 2.4 Logout (`POST /api/v1/auth/logout`)
Sets `revokedAt = now()` on the current session immediately. Any subsequent call with the same token fails with `401 SESSION_EXPIRED`.

---

## 3. Team User Management (`/api/v1/users`)

- `GET /api/v1/users`: Lists all team users (`id`, `name`, `email`, `isActive`, `createdAt`, `updatedAt`).
- `POST /api/v1/users`: Creates a new team user (`name`, `email`, `password`). Email is normalized to lowercase and must be unique (`409 EMAIL_ALREADY_IN_USE`).
- `PATCH /api/v1/users/:id`: Updates `name`, `email`, `password`, or `isActive`.
  - **Immediate revocation:** Setting `isActive: false` or changing `password` revokes all open sessions for that user in the same flow, forcing immediate re-authentication (or blocking login if deactivated).

---

## 4. Next.js Integration Pattern (Client & Middleware)

### 4.1 Token Storage Recommendation
For a Next.js App Router frontend:
- Store `accessToken` in an **`HttpOnly`, `SameSite=Lax`, `Secure` (in prod) cookie** via a Next.js Route Handler (`/api/session/login` and `/api/session/logout`), or attach it in a centralized API client.
- Set the cookie `maxAge` to `3600` seconds (matching `SESSION_TTL_SECONDS`).

### 4.2 Centralized Fetch Interceptor (Handling `401`)
Because sessions expire strictly after 1 hour with no refresh, your Next.js API helper should intercept any `401` response, clear local session state, and redirect to `/login`:

```typescript
// src/lib/api-client.ts (Next.js example)
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

export async function apiFetch<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (res.status === 401) {
    // Session expired (1h limit), revoked, or user deactivated
    if (typeof window !== 'undefined') {
      window.location.href = '/login?reason=session_expired';
    }
    throw new Error('SESSION_EXPIRED');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Request failed' }));
    throw err;
  }

  return res.json() as Promise<T>;
}
```

### 4.3 Proactive UX Countdown (Optional)
Use `expiresAt` returned by `POST /auth/login` and `GET /auth/me` to display a subtle session timer or warn the user 5 minutes before the 1-hour cutoff so unsaved form data is not lost.
