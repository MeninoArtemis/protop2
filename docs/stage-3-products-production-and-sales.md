# Stage 3 — Product Catalog, Production & Sales Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar os módulos de catálogo de produtos (`products`), produção industrial (`productions`, saldo de produto acabado e custo de material por unidade produzida) e vendas/contas a receber (`sales`).

**Architecture:** Três módulos NestJS independentes (`ProductsModule`, `ProductionsModule`, `SalesModule`) operando sobre PostgreSQL via `PrismaService`. O catálogo `products` é opcional para lançamentos de produção/vendas, vincula automaticamente pelo nome normalizado quando existente, propaga renomeações em cascata via transação e preserva o histórico (`onDelete: SetNull`) caso um item do catálogo seja removido.

**Tech Stack:** NestJS 11, Prisma 6, PostgreSQL 16 (`Decimal`), `class-validator`, `@nestjs/swagger`, Jest + Supertest.

## Global Constraints

- Naming 100% em inglês em rotas, DTOs, serviços e respostas JSON.
- Nenhum arquivo do protótipo estático na raiz pode ser modificado.
- Nome de produto no catálogo (`products.name`) deve ser único de forma *case-insensitive* (`409 PRODUCT_ALREADY_EXISTS`).
- Renomear um produto em `PATCH /api/v1/products/:id` deve atualizar `productName` em `productions` e `sales` vinculados dentro da mesma `prisma.$transaction`.
- Em `sales`, `discount <= quantity * unitPrice` (`422 DISCOUNT_EXCEEDS_GROSS_TOTAL`) e `dueDate = null` sempre que `isPaid === true`.

---

## File Structure (Stage 3)

- Create: `backend/src/modules/products/` (`products.module.ts`, `products.service.ts`, `products.controller.ts`, `dto/create-product.dto.ts`, `dto/update-product.dto.ts`) — Catálogo de produtos acabados + cascata transacional de renomeação.
- Create: `backend/src/modules/productions/` (`productions.module.ts`, `productions.service.ts`, `productions.controller.ts`, `dto/create-production.dto.ts`, `dto/update-production.dto.ts`, `dto/production-query.dto.ts`) — CRUD de lotes produzidos + `GET /finished-stock` + `GET /unit-costs`.
- Create: `backend/src/modules/sales/` (`sales.module.ts`, `sales.service.ts`, `sales.controller.ts`, `dto/create-sale.dto.ts`, `dto/update-sale.dto.ts`) — CRUD de vendas + validação financeira de descontos + `PATCH /:id/toggle-paid`.
- Modify: `backend/src/app.module.ts` — Registrar `ProductsModule`, `ProductionsModule` e `SalesModule`.
- Create: `backend/test/production-sales.e2e-spec.ts` — Suíte E2E cobrindo catálogo, cascata de nome, custo por unidade, saldo acabado e vendas.

---

### Task 1: `ProductsModule` e `ProductionsModule` (`finished-stock` & `unit-costs`)

**Files:**
- Create: `backend/src/modules/products/dto/create-product.dto.ts` & `update-product.dto.ts`
- Create: `backend/src/modules/products/products.service.ts`, `products.controller.ts`, `products.module.ts`
- Create: `backend/src/modules/productions/dto/create-production.dto.ts`, `update-production.dto.ts`, `production-query.dto.ts`
- Create: `backend/src/modules/productions/productions.service.ts`, `productions.controller.ts`, `productions.module.ts`

**Interfaces:**
- Consumes: `PrismaService`, `DomainException`, `PeriodQueryDto`, `toNum`, `round2`, `round3`, `parseIsoDate`, `formatIsoDate`
- Produces:
  - `ProductsService.findMatchingProduct(name: string)` (busca case-insensitive para vínculo automático em produção e vendas)
  - Endpoints `/api/v1/products` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`)
  - Endpoints `/api/v1/productions` (`GET`, `GET /finished-stock`, `GET /unit-costs`, `POST`, `PATCH /:id`, `DELETE /:id`)

- [ ] **Step 1: Implementar `ProductsModule` com unicidade case-insensitive e cascata transacional**

Regras em `ProductsService`:
```typescript
async create(dto: CreateProductDto) {
  const trimmedName = dto.name.trim();
  const conflict = await this.prisma.product.findFirst({
    where: { name: { equals: trimmedName, mode: 'insensitive' } },
  });
  if (conflict) {
    throw new DomainException(HttpStatus.CONFLICT, 'PRODUCT_ALREADY_EXISTS', 'A product with this name already exists.');
  }

  return this.prisma.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        name: trimmedName,
        unit: dto.unit?.trim() || 'pct',
        defaultGoal: dto.defaultGoal ?? null,
      },
    });
    // Backfill existing unlinked productions/sales matching by name
    await tx.production.updateMany({
      where: { productId: null, productName: { equals: trimmedName, mode: 'insensitive' } },
      data: { productId: created.id, productName: created.name },
    });
    await tx.sale.updateMany({
      where: { productId: null, productName: { equals: trimmedName, mode: 'insensitive' } },
      data: { productId: created.id, productName: created.name },
    });
    return created;
  });
}

async update(id: string, dto: UpdateProductDto) {
  return this.prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(HttpStatus.NOT_FOUND, 'PRODUCT_NOT_FOUND', 'Product not found.');
    }

    const nextName = dto.name ? dto.name.trim() : existing.name;
    if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
      const conflict = await tx.product.findFirst({
        where: { name: { equals: nextName, mode: 'insensitive' }, NOT: { id } },
      });
      if (conflict) {
        throw new DomainException(HttpStatus.CONFLICT, 'PRODUCT_ALREADY_EXISTS', 'A product with this name already exists.');
      }
    }

    const updated = await tx.product.update({
      where: { id },
      data: {
        name: nextName,
        unit: dto.unit !== undefined ? dto.unit.trim() || 'pct' : undefined,
        defaultGoal: dto.defaultGoal !== undefined ? dto.defaultGoal : undefined,
      },
    });

    if (nextName !== existing.name) {
      await tx.production.updateMany({
        where: { OR: [{ productId: id }, { productName: { equals: existing.name, mode: 'insensitive' } }] },
        data: { productId: id, productName: nextName },
      });
      await tx.sale.updateMany({
        where: { OR: [{ productId: id }, { productName: { equals: existing.name, mode: 'insensitive' } }] },
        data: { productId: id, productName: nextName },
      });
    }

    return updated;
  });
}
```

- [ ] **Step 2: Implementar `ProductionsModule` com `finished-stock` e `unit-costs`**

Regras em `ProductionsService`:
- `create` / `update`: vincula `productId` automaticamente se houver produto cadastrado com o mesmo nome (`mode: 'insensitive'`); calcula `goalAttainmentPct = goal > 0 ? Math.round((quantity / goal) * 100) : null` na serialização.
- `getFinishedStock()`:
  - Agrega `products`, `productions` (`groupBy productName`) e `sales` (`groupBy productName`) normalizando por `name.toLowerCase()`.
  - Retorna lista ordenada alfabeticamente:
    `{ productName, unit, producedQuantity, soldQuantity, stockQuantity, status: stock > 0 ? 'AVAILABLE' : stock === 0 ? 'ZERO' : 'OVER_SOLD' }`.
- `getUnitCosts(query: PeriodQueryDto)`:
  - Filtra `productions` e `materialConsumptions` no intervalo `[from, to]`.
  - Agrupa por `area.trim().toLowerCase()` preservando o rótulo original.
  - Para cada setor, se todas as produções do setor no período usam uma única `unit` e `materialCost > 0`, retorna `costPerUnit = round2(materialCost / producedQuantity)`; caso contrário `costPerUnit = null` (exatamente como no protótipo quando há unidades mistas no mesmo setor).

- [ ] **Step 3: Comitar `ProductsModule` e `ProductionsModule`**

```bash
git add backend/src/modules/products backend/src/modules/productions
git commit -m "feat(production): add product catalog with cascade rename, productions, finished stock, and unit costs"
```

---

### Task 2: `SalesModule` e Suíte E2E Completa da Stage 3

**Files:**
- Create: `backend/src/modules/sales/dto/create-sale.dto.ts` & `update-sale.dto.ts`
- Create: `backend/src/modules/sales/sales.service.ts`, `sales.controller.ts`, `sales.module.ts`
- Modify: `backend/src/app.module.ts`
- Create: `backend/test/production-sales.e2e-spec.ts`

**Interfaces:**
- Consumes: `ProductsModule`, `PrismaService`, `DomainException`, `PeriodQueryDto`
- Produces:
  - Endpoints `/api/v1/sales` (`GET`, `POST`, `PATCH /:id`, `PATCH /:id/toggle-paid`, `DELETE /:id`)

- [ ] **Step 1: Escrever o teste E2E em `backend/test/production-sales.e2e-spec.ts`**

```typescript
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDatabaseAndSeedAdmin } from './setup-e2e';

describe('Products, Production & Sales (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let token: string;

  beforeAll(async () => {
    const setup = await createTestApp();
    app = setup.app;
    prisma = setup.prisma;
  });

  beforeEach(async () => {
    await resetDatabaseAndSeedAdmin(prisma);
    const login = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@test.local', password: 'AdminPass123!' });
    token = login.body.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it('tracks finished stock, cascades product rename, computes unit costs, and validates sale discounts', async () => {
    const prodRes = await request(app.getHttpServer())
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Trash Bag 50L', unit: 'pct', defaultGoal: 200 })
      .expect(201);

    await request(app.getHttpServer())
      .post('/api/v1/productions')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        line: 'Line 1',
        productName: 'Trash Bag 50L',
        unit: 'pct',
        area: 'Cutting 01',
        quantity: 250,
        goal: 200,
      })
      .expect(201);

    // Reject discount greater than gross sale total
    const badSale = await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        productName: 'Trash Bag 50L',
        unit: 'pct',
        quantity: 10,
        unitPrice: 20,
        discount: 250,
        isPaid: true,
      })
      .expect(422);
    expect(badSale.body.code).toBe('DISCOUNT_EXCEEDS_GROSS_TOTAL');

    // Valid unpaid sale of 100 pct
    const saleRes = await request(app.getHttpServer())
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        productName: 'Trash Bag 50L',
        unit: 'pct',
        quantity: 100,
        unitPrice: 20,
        discount: 50,
        customer: 'Supermarket ABC',
        isPaid: false,
        dueDate: '2026-12-20',
      })
      .expect(201);

    expect(saleRes.body.totalAmount).toBe(1950);

    // Rename product in catalog and verify cascade on finished-stock and sales
    await request(app.getHttpServer())
      .patch(`/api/v1/products/${prodRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Reinforced Trash Bag 50L' })
      .expect(200);

    const stockRes = await request(app.getHttpServer())
      .get('/api/v1/productions/finished-stock')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(stockRes.body).toEqual([
      expect.objectContaining({
        productName: 'Reinforced Trash Bag 50L',
        producedQuantity: 250,
        soldQuantity: 100,
        stockQuantity: 150,
        status: 'AVAILABLE',
      }),
    ]);

    // Toggle sale to paid -> dueDate becomes null
    const paidRes = await request(app.getHttpServer())
      .patch(`/api/v1/sales/${saleRes.body.id}/toggle-paid`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(paidRes.body.isPaid).toBe(true);
    expect(paidRes.body.dueDate).toBeNull();
  });
});
```

- [ ] **Step 2: Rodar E2E para verificar falha antes de implementar `SalesModule`**

Run (em `backend/`): `npm run test:e2e -- production-sales.e2e-spec.ts`  
Expected: FAIL (`404 Not Found` em `/api/v1/sales`).

- [ ] **Step 3: Implementar `SalesModule` e registrar os 3 módulos em `AppModule`**

Regras em `SalesService`:
- Valida `quantity > 0`, `unitPrice >= 0`, `discount >= 0`.
- Calcula `grossAmount = quantity * unitPrice`; se `discount > grossAmount`, lança `DomainException(HttpStatus.UNPROCESSABLE_ENTITY, 'DISCOUNT_EXCEEDS_GROSS_TOTAL', 'Discount cannot exceed gross sale value.')`.
- Força `dueDate = isPaid ? null : parseIsoDate(dueDate)`.
- Retorna cada venda serializada com `totalAmount = round2(Math.max(0, grossAmount - discount))`.
- `togglePaid(id)` inverte `isPaid` e zera `dueDate` quando `isPaid === true`.

- [ ] **Step 4: Rodar suíte completa de testes unitários e E2E**

Run (em `backend/`):
```bash
npm test
npm run test:e2e
```
Expected: PASS em todas as suítes das Etapas 1, 2 e 3.

- [ ] **Step 5: Comitar conclusão da Stage 3**

```bash
git add backend/src backend/test
git commit -m "feat(sales): add sales module with discount validation, receivables toggle, and E2E tests"
```
