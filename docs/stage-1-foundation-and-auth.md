# Stage 1 — Foundation, Database & 1-Hour Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Subir a base completa do monolito NestJS em `backend/` com PostgreSQL 16 via Docker, schema Prisma das 11 tabelas + migration inicial + seed de administrador, padronização global de validação/erros/Swagger e autenticação segura com sessão rígida de 1 hora validada em todas as rotas.

**Architecture:** Monolito modular em NestJS (`backend/`) conectado ao PostgreSQL via `PrismaService` global. A segurança usa `JwtAuthGuard` registrado como `APP_GUARD` global combinado à tabela `user_sessions` (expiração estrita de 1h sem refresh silencioso e revogação imediata em logout ou inativação do usuário).

**Tech Stack:** Node.js 22 LTS, NestJS 11, TypeScript 5, Prisma 6, PostgreSQL 16 (Docker), `@nestjs/jwt`, `@nestjs/swagger`, `bcrypt`, `class-validator`, `class-transformer`, Jest + Supertest.

## Global Constraints

- Naming 100% em inglês em todo o código, rotas (`/api/v1/...`), DTOs, modelos Prisma e colunas SQL (`snake_case` via `@map`/`@@map`).
- Nenhum arquivo do protótipo estático na raiz (`index.html`, `style.css`, `app.js`, `js/`, `banco-fabrica.json`) pode ser modificado ou removido nesta etapa.
- Valores monetários e quantidades no banco usam exclusivamente `Decimal` no PostgreSQL (nunca `Float`).
- Sessão máxima de 1 hora (`3600s`): após `expiresAt` ou `revokedAt !== null` ou `user.isActive === false`, qualquer rota protegida retorna `401 Unauthorized`.
- Não existe rota pública de auto-cadastro (`sign-up`); apenas `GET /api/v1/health` e `POST /api/v1/auth/login` são `@Public()`.

---

## File Structure (Stage 1)

- Create: `docker-compose.yml` — Containers `postgres` (porta `5432`) e `postgres_test` (porta `5433`) para desenvolvimento e testes E2E isolados, mais serviço `api`.
- Create: `backend/Dockerfile` — Imagem Node 22 Alpine para rodar a API NestJS.
- Create: `backend/.env.example` — Template de variáveis de ambiente (`DATABASE_URL`, `JWT_SECRET`, `INITIAL_ADMIN_*`, `PORT`).
- Create: `backend/package.json`, `backend/tsconfig.json`, `backend/tsconfig.build.json`, `backend/nest-cli.json` — Configuração do projeto NestJS + scripts Prisma e Jest.
- Create: `backend/prisma/schema.prisma` — Modelagem completa das 11 tabelas e 2 enums do MVP.
- Create: `backend/prisma/seed.ts` — Criação idempotente do usuário admin inicial.
- Create: `backend/src/prisma/prisma.service.ts` & `backend/src/prisma/prisma.module.ts` — Conexão global com PostgreSQL.
- Create: `backend/src/common/exceptions/domain.exception.ts` — Exceção padronizada com `code` semântico.
- Create: `backend/src/common/filters/all-exceptions.filter.ts` — Envelope global `{ statusCode, code, message, timestamp, path }`.
- Create: `backend/src/common/decorators/public.decorator.ts` & `backend/src/common/decorators/current-user.decorator.ts` — Decorators de rota pública e usuário autenticado.
- Create: `backend/src/common/dto/period-query.dto.ts` & `backend/src/common/utils/decimal.util.ts` — Utilitários compartilhados pelas etapas seguintes.
- Create: `backend/src/modules/health/health.controller.ts` & `health.module.ts` — `GET /api/v1/health`.
- Create: `backend/src/modules/users/` (`users.module.ts`, `users.service.ts`, `users.controller.ts`, `dto/create-user.dto.ts`, `dto/update-user.dto.ts`) — Gestão de usuários e revogação automática de sessões ao inativar/trocar senha.
- Create: `backend/src/modules/auth/` (`auth.module.ts`, `auth.service.ts`, `auth.controller.ts`, `guards/jwt-auth.guard.ts`, `dto/login.dto.ts`) — Login, Logout, Me e Guard global de 1 hora.
- Create: `backend/src/app.module.ts` & `backend/src/main.ts` — Bootstrap, `ValidationPipe`, CORS e Swagger (`/api/docs`).
- Create: `backend/test/jest-e2e.json`, `backend/test/setup-e2e.ts`, `backend/test/auth-users.e2e-spec.ts` — Suíte E2E cobrindo segurança e ciclo completo de sessão de 1h.

---

### Task 1: Docker Compose, Scaffold NestJS e Utilitários Comuns

**Files:**
- Create: `docker-compose.yml`
- Create: `backend/Dockerfile`
- Create: `backend/.env.example`
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/tsconfig.build.json`
- Create: `backend/nest-cli.json`
- Create: `backend/src/common/exceptions/domain.exception.ts`
- Create: `backend/src/common/filters/all-exceptions.filter.ts`
- Create: `backend/src/common/decorators/public.decorator.ts`
- Create: `backend/src/common/decorators/current-user.decorator.ts`
- Create: `backend/src/common/dto/period-query.dto.ts`
- Create: `backend/src/common/utils/decimal.util.ts`
- Create: `backend/src/common/utils/decimal.util.spec.ts`

**Interfaces:**
- Produces:
  - `DomainException(status: HttpStatus, code: string, message: string)`
  - `AllExceptionsFilter`
  - `@Public()`, `IS_PUBLIC_KEY`
  - `@CurrentUser()`, `AuthenticatedUser { userId: string; sessionId: string; email: string; name: string }`
  - `PeriodQueryDto { from?: string; to?: string; search?: string }`
  - `toNum(val)`, `round2(val)`, `parseIsoDate(dateStr)`, `formatIsoDate(date)`

- [ ] **Step 1: Criar `docker-compose.yml`, `backend/Dockerfile` e configs do NestJS**

Criar `docker-compose.yml` na raiz:
```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: factory_mvp_db
    restart: unless-stopped
    environment:
      POSTGRES_USER: factory
      POSTGRES_PASSWORD: factory_dev_password
      POSTGRES_DB: factory_mvp
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U factory -d factory_mvp"]
      interval: 5s
      timeout: 5s
      retries: 10

  postgres_test:
    image: postgres:16-alpine
    container_name: factory_mvp_db_test
    restart: unless-stopped
    environment:
      POSTGRES_USER: factory
      POSTGRES_PASSWORD: factory_test_password
      POSTGRES_DB: factory_mvp_test
    ports:
      - "5433:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U factory -d factory_mvp_test"]
      interval: 5s
      timeout: 5s
      retries: 10

  api:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: factory_mvp_api
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    env_file:
      - ./backend/.env
    environment:
      DATABASE_URL: postgresql://factory:factory_dev_password@postgres:5432/factory_mvp?schema=public
    ports:
      - "3001:3001"

volumes:
  pgdata:
```

Criar `backend/Dockerfile`:
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY prisma ./prisma/
RUN npx prisma generate
COPY . .
RUN npm run build
EXPOSE 3001
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start:prod"]
```

Criar `backend/.env.example` (e copiar para `backend/.env` local ignorado no `.gitignore`):
```env
PORT=3001
DATABASE_URL="postgresql://factory:factory_dev_password@localhost:5432/factory_mvp?schema=public"
TEST_DATABASE_URL="postgresql://factory:factory_test_password@localhost:5433/factory_mvp_test?schema=public"
JWT_SECRET="replace-with-strong-32-char-secret-in-production"
SESSION_TTL_SECONDS=3600
INITIAL_ADMIN_NAME="Factory Admin"
INITIAL_ADMIN_EMAIL="admin@factory.local"
INITIAL_ADMIN_PASSWORD="ChangeMe123!"
CORS_ORIGIN="http://localhost:3000"
```

Criar `backend/package.json`:
```json
{
  "name": "factory-management-backend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:seed": "ts-node prisma/seed.ts",
    "test": "jest",
    "test:e2e": "jest --config ./test/jest-e2e.json --runInBand"
  },
  "dependencies": {
    "@nestjs/common": "^11.0.0",
    "@nestjs/config": "^4.0.0",
    "@nestjs/core": "^11.0.0",
    "@nestjs/jwt": "^11.0.0",
    "@nestjs/platform-express": "^11.0.0",
    "@nestjs/swagger": "^11.0.0",
    "@prisma/client": "^6.4.0",
    "bcrypt": "^5.1.1",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "reflect-metadata": "^0.2.2",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@nestjs/cli": "^11.0.0",
    "@nestjs/testing": "^11.0.0",
    "@types/bcrypt": "^5.0.2",
    "@types/express": "^5.0.0",
    "@types/jest": "^29.5.14",
    "@types/node": "^22.10.0",
    "@types/supertest": "^6.0.2",
    "jest": "^29.7.0",
    "prisma": "^6.4.0",
    "supertest": "^7.0.0",
    "ts-jest": "^29.2.5",
    "ts-node": "^10.9.2",
    "typescript": "^5.7.3"
  },
  "jest": {
    "moduleFileExtensions": ["js", "json", "ts"],
    "rootDir": "src",
    "testRegex": ".*\\.spec\\.ts$",
    "transform": { "^.+\\.(t|j)s$": "ts-jest" },
    "testEnvironment": "node"
  }
}
```

Criar `backend/tsconfig.json`, `backend/tsconfig.build.json`, `backend/nest-cli.json` e `.gitignore` em `backend/` ignorando `node_modules/`, `dist/` e `.env`.

- [ ] **Step 2: Escrever o teste unitário falhando para `decimal.util.ts`**

Criar `backend/src/common/utils/decimal.util.spec.ts`:
```typescript
import { toNum, round2, parseIsoDate, formatIsoDate } from './decimal.util';

describe('decimal and date utils', () => {
  it('converts numbers and string-like decimals safely', () => {
    expect(toNum('12.345')).toBe(12.345);
    expect(toNum(null)).toBe(0);
    expect(round2(10.556)).toBe(10.56);
  });

  it('parses and formats YYYY-MM-DD dates in UTC without timezone shift', () => {
    const parsed = parseIsoDate('2026-12-01');
    expect(formatIsoDate(parsed)).toBe('2026-12-01');
    expect(formatIsoDate(null)).toBeNull();
  });
});
```

- [ ] **Step 3: Instalar dependências e rodar o teste para vê-lo falhar**

Run (em `backend/`): `npm install && npm test -- decimal.util.spec.ts`  
Expected: FAIL (`Cannot find module './decimal.util'`).

- [ ] **Step 4: Implementar utilitários, decorators, `PeriodQueryDto`, `DomainException` e `AllExceptionsFilter`**

Criar `backend/src/common/utils/decimal.util.ts`:
```typescript
export function toNum(val: unknown): number {
  if (val === null || val === undefined) return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const parsed = Number(String(val));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function round3(val: number): number {
  return Math.round((val + Number.EPSILON) * 1000) / 1000;
}

export function parseIsoDate(dateStr?: string | null): Date {
  if (!dateStr) {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function formatIsoDate(date?: Date | null): string | null {
  if (!date) return null;
  return date.toISOString().slice(0, 10);
}
```

Criar `backend/src/common/exceptions/domain.exception.ts`:
```typescript
import { HttpException, HttpStatus } from '@nestjs/common';

export class DomainException extends HttpException {
  constructor(
    statusCode: HttpStatus,
    public readonly code: string,
    message: string,
  ) {
    super({ statusCode, code, message }, statusCode);
  }
}
```

Criar `backend/src/common/filters/all-exceptions.filter.ts`:
```typescript
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_SERVER_ERROR';
    let message: string | string[] = 'Unexpected internal server error.';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse() as Record<string, unknown> | string;
      if (typeof body === 'string') {
        message = body;
      } else {
        code = (body.code as string) || HttpStatus[statusCode] || 'HTTP_ERROR';
        message = (body.message as string | string[]) || exception.message;
      }
    }

    res.status(statusCode).json({
      statusCode,
      code,
      message,
      timestamp: new Date().toISOString(),
      path: req.url,
    });
  }
}
```

Criar `backend/src/common/decorators/public.decorator.ts`:
```typescript
import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
```

Criar `backend/src/common/decorators/current-user.decorator.ts`:
```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface AuthenticatedUser {
  userId: string;
  sessionId: string;
  email: string;
  name: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user as AuthenticatedUser;
  },
);
```

Criar `backend/src/common/dto/period-query.dto.ts`:
```typescript
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Matches } from 'class-validator';

export class PeriodQueryDto {
  @ApiPropertyOptional({ example: '2026-12-01' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'from must be YYYY-MM-DD' })
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-31' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'to must be YYYY-MM-DD' })
  to?: string;

  @ApiPropertyOptional({ example: 'PEBD' })
  @IsOptional()
  @IsString()
  search?: string;
}
```

- [ ] **Step 5: Rodar o teste unitário e comitar**

Run (em `backend/`): `npm test -- decimal.util.spec.ts`  
Expected: PASS (2 tests passed).

```bash
git add docker-compose.yml backend/
git commit -m "chore(backend): scaffold NestJS project, Docker Compose, and common utilities"
```

---

### Task 2: Prisma Schema Completo (11 Tabelas), Migration Inicial, `PrismaModule` e Seed

**Files:**
- Create: `backend/prisma/schema.prisma`
- Create: `backend/prisma/seed.ts`
- Create: `backend/src/prisma/prisma.service.ts`
- Create: `backend/src/prisma/prisma.module.ts`

**Interfaces:**
- Produces:
  - `PrismaService` global injetável em qualquer módulo
  - Modelos Prisma gerados (`User`, `UserSession`, `Material`, `MaterialEntry`, `MaterialConsumption`, `MaterialLoss`, `Product`, `Production`, `Sale`, `Expense`, `PartnerCredit`, `LossKind`, `ExpenseKind`)

- [ ] **Step 1: Subir containers de banco PostgreSQL (`postgres` e `postgres_test`)**

Run: `docker compose up -d postgres postgres_test`  
Expected: Containers `factory_mvp_db` e `factory_mvp_db_test` com status `healthy`.

- [ ] **Step 2: Criar `backend/prisma/schema.prisma` exatamente conforme Seção 4 da Spec**

Copiar integralmente os 2 enums (`LossKind`, `ExpenseKind`) e os 11 models de `docs/00-backend-architecture-spec.md` com `datasource db { provider = "postgresql"; url = env("DATABASE_URL") }` e `generator client { provider = "prisma-client-js" }`.

- [ ] **Step 3: Criar `PrismaService`, `PrismaModule` e `prisma/seed.ts`**

Criar `backend/src/prisma/prisma.service.ts`:
```typescript
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
```

Criar `backend/src/prisma/prisma.module.ts`:
```typescript
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

Criar `backend/prisma/seed.ts`:
```typescript
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.INITIAL_ADMIN_EMAIL || 'admin@factory.local').trim().toLowerCase();
  const name = (process.env.INITIAL_ADMIN_NAME || 'Factory Admin').trim();
  const password = process.env.INITIAL_ADMIN_PASSWORD || 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { email },
    update: { name, isActive: true },
    create: { name, email, passwordHash, isActive: true },
  });

  console.log(`Seeded initial admin user: ${email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
```

- [ ] **Step 4: Gerar migration inicial e rodar seed**

Run (em `backend/`):
```bash
npx prisma migrate dev --name init_factory_mvp
npm run prisma:seed
```
Expected: Migration criada em `backend/prisma/migrations/..._init_factory_mvp/migration.sql` e output `Seeded initial admin user: admin@factory.local`.

- [ ] **Step 5: Comitar banco e Prisma**

```bash
git add backend/prisma backend/src/prisma
git commit -m "feat(db): add complete Prisma schema, initial migration, and admin seed"
```

---

### Task 3: `HealthModule`, `UsersModule`, `AuthModule` (Sessão de 1h) e Bootstrap + Testes E2E

**Files:**
- Create: `backend/src/modules/health/health.controller.ts`
- Create: `backend/src/modules/health/health.module.ts`
- Create: `backend/src/modules/users/dto/create-user.dto.ts`
- Create: `backend/src/modules/users/dto/update-user.dto.ts`
- Create: `backend/src/modules/users/users.service.ts`
- Create: `backend/src/modules/users/users.controller.ts`
- Create: `backend/src/modules/users/users.module.ts`
- Create: `backend/src/modules/auth/dto/login.dto.ts`
- Create: `backend/src/modules/auth/guards/jwt-auth.guard.ts`
- Create: `backend/src/modules/auth/auth.service.ts`
- Create: `backend/src/modules/auth/auth.controller.ts`
- Create: `backend/src/modules/auth/auth.module.ts`
- Create: `backend/src/app.bootstrap.ts`
- Create: `backend/src/app.module.ts`
- Create: `backend/src/main.ts`
- Create: `backend/test/jest-e2e.json`
- Create: `backend/test/setup-e2e.ts`
- Create: `backend/test/auth-users.e2e-spec.ts`

**Interfaces:**
- Consumes: `PrismaService`, `DomainException`, `@Public()`, `@CurrentUser()`, `AllExceptionsFilter`
- Produces:
  - `configureApp(app: INestApplication)` (reutilizado em `main.ts` e em todos os testes E2E das Etapas 1–4)
  - Rotas REST `/api/v1/health`, `/api/v1/auth/{login,logout,me}`, `/api/v1/users`
  - `APP_GUARD` global aplicando expiração rígida de 1 hora (`SESSION_TTL_SECONDS = 3600`)

- [ ] **Step 1: Escrever a suíte E2E de autenticação e sessão de 1 hora falhando**

Criar `backend/test/jest-e2e.json`:
```json
{
  "moduleFileExtensions": ["js", "json", "ts"],
  "rootDir": ".",
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": { "^.+\\.(t|j)s$": "ts-jest" }
}
```

Criar `backend/test/setup-e2e.ts`:
```typescript
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.bootstrap';
import { PrismaService } from '../src/prisma/prisma.service';

export async function createTestApp(): Promise<{ app: INestApplication; prisma: PrismaService }> {
  process.env.DATABASE_URL =
    process.env.TEST_DATABASE_URL ||
    'postgresql://factory:factory_test_password@localhost:5433/factory_mvp_test?schema=public';
  process.env.JWT_SECRET = 'test-jwt-secret-key-32-characters-minimum';
  process.env.SESSION_TTL_SECONDS = '3600';

  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  const prisma = app.get(PrismaService);
  return { app, prisma };
}

export async function resetDatabaseAndSeedAdmin(prisma: PrismaService) {
  await prisma.$transaction([
    prisma.materialConsumption.deleteMany(),
    prisma.materialLoss.deleteMany(),
    prisma.materialEntry.deleteMany(),
    prisma.material.deleteMany(),
    prisma.sale.deleteMany(),
    prisma.production.deleteMany(),
    prisma.product.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.partnerCredit.deleteMany(),
    prisma.userSession.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash('AdminPass123!', 10);
  return prisma.user.create({
    data: {
      name: 'Test Admin',
      email: 'admin@test.local',
      passwordHash,
      isActive: true,
    },
  });
}
```

Criar `backend/test/auth-users.e2e-spec.ts`:
```typescript
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDatabaseAndSeedAdmin } from './setup-e2e';

describe('Auth & Users (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const setup = await createTestApp();
    app = setup.app;
    prisma = setup.prisma;
  });

  beforeEach(async () => {
    await resetDatabaseAndSeedAdmin(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('allows public healthcheck and blocks protected routes without token', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    const res = await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    expect(res.body.code).toBe('MISSING_TOKEN');
  });

  it('logs in with 1h expiration, validates /auth/me, and invalidates on logout', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' })
      .expect(200);

    expect(loginRes.body.accessToken).toBeDefined();
    expect(loginRes.body.expiresAt).toBeDefined();

    const token = loginRes.body.accessToken;

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(meRes.body.user.email).toBe('admin@test.local');

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const afterLogout = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
    expect(afterLogout.body.code).toBe('SESSION_EXPIRED');
  });

  it('rejects requests as soon as the 1-hour session expires in DB', async () => {
    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' })
      .expect(200);

    const token = loginRes.body.accessToken;

    await prisma.userSession.updateMany({
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const expiredRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
    expect(expiredRes.body.code).toBe('SESSION_EXPIRED');
  });

  it('creates a team user and immediately revokes their session if deactivated', async () => {
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' })
      .expect(200);
    const adminToken = adminLogin.body.accessToken;

    const created = await request(app.getHttpServer())
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Partner Two', email: 'partner2@test.local', password: 'PartnerPassword1!' })
      .expect(201);

    const partnerLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'partner2@test.local', password: 'PartnerPassword1!' })
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/api/v1/users/${created.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${partnerLogin.body.accessToken}`)
      .expect(401);
  });
});
```

- [ ] **Step 2: Aplicar migrations no banco de teste e rodar E2E para verificar falha**

Run (em `backend/`):
```bash
DATABASE_URL="postgresql://factory:factory_test_password@localhost:5433/factory_mvp_test?schema=public" npx prisma migrate deploy
npm run test:e2e
```
Expected: FAIL (`Cannot find module '../src/app.module'`).

- [ ] **Step 3: Implementar `HealthModule`, `UsersModule`, `AuthModule`, `app.bootstrap.ts`, `app.module.ts` e `main.ts`**

Criar `backend/src/modules/health/health.controller.ts` & `health.module.ts`:
```typescript
import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Check API and database health' })
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
```

Criar DTOs e serviço de `UsersModule` (`backend/src/modules/users/`):
- `CreateUserDto`: `name` (`@IsString`, `@MinLength(2)`), `email` (`@IsEmail`), `password` (`@IsString`, `@MinLength(8)`).
- `UpdateUserDto`: `name?`, `password?`, `isActive?` (`@IsBoolean`).
- `UsersService`:
  - `findAll()` retornando `{ id, name, email, isActive, createdAt, updatedAt }` (nunca `passwordHash`).
  - `create(dto)` normalizando `email.toLowerCase()`, lançando `DomainException(HttpStatus.CONFLICT, 'EMAIL_ALREADY_EXISTS', ...)` se duplicado, gravando `bcrypt.hash(dto.password, 12)`.
  - `update(id, dto)` em `prisma.$transaction`: se `dto.isActive === false` ou `dto.password` for alterado, executa `tx.userSession.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })`.

Criar `AuthModule` (`backend/src/modules/auth/`):
- `LoginDto`: `email` (`@IsEmail`), `password` (`@IsString`, `@MinLength(1)`).
- `AuthService`:
  - `login(dto)`: valida usuário ativo e `bcrypt.compare`; cria `userSession` com `expiresAt = new Date(Date.now() + ttlSeconds * 1000)` (`ttlSeconds = Number(process.env.SESSION_TTL_SECONDS) || 3600`); assina JWT com `{ sub: user.id, sid: session.id, email: user.email }` e `expiresIn: ttlSeconds`; retorna `{ accessToken, expiresAt, user: { id, name, email } }`.
  - `me(user: AuthenticatedUser)`: busca `session` atual e retorna `{ user: { id, name, email }, expiresAt: session.expiresAt }`.
  - `logout(sessionId: string)`: marca `revokedAt = new Date()` em `user_sessions`.
- `JwtAuthGuard`:
  - Checa `Reflector` por `IS_PUBLIC_KEY`. Se público, retorna `true`.
  - Extrai header `Authorization: Bearer <token>`; se ausente, lança `DomainException(HttpStatus.UNAUTHORIZED, 'MISSING_TOKEN', 'Access token is required.')`.
  - Verifica assinatura/expiração via `JwtService.verifyAsync`; se falhar, lança `DomainException(HttpStatus.UNAUTHORIZED, 'SESSION_EXPIRED', 'Session expired or token is invalid. Please log in again.')`.
  - Consulta `prisma.userSession.findUnique({ where: { id: payload.sid }, include: { user: true } })`. Se `!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive`, lança `DomainException(HttpStatus.UNAUTHORIZED, 'SESSION_EXPIRED', 'Session expired. Please log in again.')`.
  - Preenche `request.user = { userId: session.user.id, sessionId: session.id, email: session.user.email, name: session.user.name }`.

Criar `backend/src/app.bootstrap.ts`, `backend/src/app.module.ts` (registrando `APP_GUARD -> JwtAuthGuard`) e `backend/src/main.ts` (configurando Swagger em `/api/docs` com `.addBearerAuth()`).

- [ ] **Step 4: Rodar testes unitários e E2E para verificar aprovação total**

Run (em `backend/`):
```bash
npm test
npm run test:e2e
```
Expected: PASS em todas as suítes (`decimal.util.spec.ts` e `auth-users.e2e-spec.ts` com 4 cenários verdes).

- [ ] **Step 5: Comitar conclusão da Stage 1**

```bash
git add backend/src backend/test
git commit -m "feat(auth): implement global 1-hour session guard, auth, users, health, and Swagger"
```
