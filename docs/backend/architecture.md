# Backend Architecture — Factory Management MVP

## 1. Overview

The backend is a **modular monolith** built with **NestJS 11 (TypeScript)**, **Prisma 6 ORM**, and **PostgreSQL 16**. It replaces the static prototype's `localStorage` / `banco-fabrica.json` storage with a transactional, authenticated REST API under `/api/v1`, ready to be consumed by a future **Next.js (TypeScript) + Tailwind CSS** frontend.

### Design Principles
- **Single-tenant operation:** One shared factory workspace used by authenticated team members. There is no public sign-up; the initial admin is created via `prisma db seed` and additional users are created by authenticated users.
- **100% English naming:** All modules, routes, DTOs, services, database tables (`snake_case` via `@map`/`@@map`), and v2 backup exports use English identifiers.
- **Strict 1-hour session security:** Every route is protected by a global `JwtAuthGuard` (`APP_GUARD`), except `GET /api/v1/health` and `POST /api/v1/auth/login` (`@Public()`).
- **Ledger-first mathematical integrity:** Monetary and quantity fields use PostgreSQL `Decimal` (`NUMERIC`), never floating-point columns. Raw material stock is derived transactionally from `entries - consumptions - losses`.

---

## 2. Environment Setup

### Prerequisites
- Node.js 20+ and npm
- Docker Desktop / Docker Compose

### Environment Variables (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and configure:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | HTTP port for the NestJS API | `3001` |
| `DATABASE_URL` | Primary PostgreSQL connection URL | `postgresql://factory:factory_dev_password@localhost:5434/factory_mvp?schema=public` |
| `TEST_DATABASE_URL` | Isolated PostgreSQL URL for E2E tests | `postgresql://factory:factory_test_password@localhost:5433/factory_mvp_test?schema=public` |
| `JWT_SECRET` | Secret key used to sign HS256 JWT tokens | `replace-with-strong-32-char-secret-in-production` |
| `SESSION_TTL_SECONDS` | Hard session lifetime in seconds (default 1 hour) | `3600` |
| `INITIAL_ADMIN_NAME` | Seeded admin display name | `Factory Admin` |
| `INITIAL_ADMIN_EMAIL` | Seeded admin email (normalized to lowercase) | `admin@factory.local` |
| `INITIAL_ADMIN_PASSWORD` | Seeded admin password (hashed with bcrypt, 12 rounds) | `ChangeMe123!` |
| `CORS_ORIGIN` | Allowed frontend origin (e.g., Next.js dev server) | `http://localhost:3000` |

### Starting Infrastructure (`docker-compose.yml`)
From the repository root:

```bash
# Start PostgreSQL (dev on port 5434, test on port 5433)
docker compose up -d postgres postgres_test

# Or start everything including the containerized API on port 3001
docker compose up -d --build
```

### Running Migrations, Seed, and Dev Server
From `backend/`:

```bash
npm install
npx prisma migrate deploy   # or: npm run prisma:migrate (development)
npm run prisma:seed         # idempotently creates the initial admin user
npm run start:dev           # starts API at http://localhost:3001/api/v1
```

Swagger UI is available at `http://localhost:3001/api/docs` and the OpenAPI JSON spec at `http://localhost:3001/api/docs-json`.

---

## 3. Modular Structure (`backend/src/`)

```text
backend/src/
├── main.ts                       # Bootstrap & Swagger (/api/docs)
├── app.bootstrap.ts              # Global prefix (/api/v1), ValidationPipe, CORS, ExceptionFilter
├── app.module.ts                 # Root module + global JwtAuthGuard (APP_GUARD)
├── prisma/                       # Global PrismaModule & PrismaService
├── common/
│   ├── decorators/               # @Public(), @CurrentUser()
│   ├── dto/                      # PeriodQueryDto (from, to, search)
│   ├── exceptions/               # DomainException (structured error codes)
│   ├── filters/                  # AllExceptionsFilter (consistent JSON error envelope)
│   └── utils/                    # Decimal/rounding & YYYY-MM-DD date helpers
└── modules/
    ├── health/                   # GET /health (API + DB connectivity)
    ├── auth/                     # Login, Logout, Me, JwtAuthGuard (1h strict sessions)
    ├── users/                    # Team user CRUD & session revocation on deactivation/password change
    ├── inventory-ledger/         # Internal transactional service: row-level lock, stock & avg cost
    ├── materials/                # Raw material catalog with computed stock & weighted average cost
    ├── material-entries/         # Material purchases & supplier payables
    ├── material-consumptions/    # Production material usage (freezes totalCost at creation)
    ├── material-losses/          # Recyclable scrap & definitive losses
    ├── products/                 # Finished product catalog (case-insensitive unique, cascade rename)
    ├── productions/              # Production batches, finished stock & area unit costs
    ├── sales/                    # Sales, discount validation & receivables
    ├── expenses/                 # Operational expenses & investments
    ├── partner-credits/          # Partner capital injections
    ├── payables/                 # Unified open payables view (material_entries + expenses)
    ├── lookups/                  # Unique sorted lists for frontend autocompletes
    ├── dashboard/                # Consolidated KPIs, low-stock alerts & top-6 rankings
    └── backups/                  # Export/Import JSON (v2 + legacy v1), Export CSV & safe Reset
```

---

## 4. Database & Concurrency Decisions

### `Decimal` Precision
All quantities and monetary values use PostgreSQL `Decimal` columns:
- Quantities (`quantity`, `minStock`, `goal`): `DECIMAL(12, 3)`
- Unit prices / unit costs (`unitCost`, `unitPrice`): `DECIMAL(12, 4)`
- Monetary totals (`extraCost`, `totalCost`, `discount`, `amount`): `DECIMAL(12, 2)`

Responses serialize decimals as plain JSON numbers rounded deterministically (`round2` for currency, `round3` for quantities) via `common/utils/decimal.util.ts`.

### Pessimistic Row-Level Lock (`InventoryLedgerService`)
To prevent negative raw material stock even under concurrent HTTP requests:
1. Every create/update/delete on `material_entries`, `material_consumptions`, and `material_losses` runs inside `prisma.$transaction`.
2. Before checking stock or applying mutations, `InventoryLedgerService.lockMaterials` executes:
   ```sql
   SELECT id FROM materials WHERE id = $1::uuid FOR UPDATE
   ```
   When editing a record and changing its `materialId`, both material UUIDs are sorted lexicographically before locking to prevent deadlocks.
3. Stock formulas:
   - `boughtQuantity = SUM(entries.quantity)`
   - `boughtCost = SUM(entries.quantity * entries.unitCost + entries.extraCost)`
   - `usedQuantity = SUM(consumptions.quantity)`
   - `lostQuantity = SUM(losses.quantity)`
   - `stock = boughtQuantity - usedQuantity - lostQuantity`
   - `averageCost = boughtQuantity > 0 ? boughtCost / boughtQuantity : 0`
   - `stockValue = stock * averageCost`
4. If a consumption/loss exceeds available stock, the transaction rolls back with `422 INSUFFICIENT_MATERIAL_STOCK`. If editing/deleting an entry would push stock below zero, it rolls back with `422 NEGATIVE_STOCK_NOT_ALLOWED`.

---

## 5. Testing & Production Build

From `backend/`:

```bash
# Unit tests (decimal helpers, ledger math, legacy JSON mapper)
npm test

# End-to-end tests (uses TEST_DATABASE_URL on localhost:5433)
npm run test:e2e

# TypeScript production build (outputs to backend/dist/)
npm run build

# Run compiled production build
npm run start:prod
```
