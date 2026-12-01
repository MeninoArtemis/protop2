# Stage 2 — Raw Materials & Transactional Inventory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar todo o ciclo de matéria-prima e estoque (`materials`, `material-entries`, `material-consumptions`, `material-losses`) com cálculo de custo médio ponderado e travas transacionais (`SELECT ... FOR UPDATE`) que impedem estoque negativo em qualquer operação (criação, edição ou exclusão retroativa).

**Architecture:** Um módulo compartilhado sem controller (`InventoryLedgerModule`) centraliza o *lock* pessimista por material no PostgreSQL e as fórmulas exatas de saldo (`boughtQty - usedQty - lostQty`) e custo médio ponderado (`boughtCost / boughtQty`). Os 4 módulos de domínio expõem endpoints REST sob `/api/v1` protegidos pelo `JwtAuthGuard` global da Stage 1.

**Tech Stack:** NestJS 11, Prisma 6 (`prisma.$transaction` + `$queryRaw`), PostgreSQL 16 (`Decimal`), `class-validator`, `@nestjs/swagger`, Jest + Supertest.

## Global Constraints

- Naming 100% em inglês em módulos, rotas, DTOs e respostas JSON.
- Nenhum arquivo do protótipo estático na raiz pode ser alterado.
- Toda mutação de estoque (`entries`, `consumptions`, `losses`) deve rodar dentro de `prisma.$transaction` adquirindo `SELECT id FROM materials WHERE id = $1::uuid FOR UPDATE` (em troca de material na edição, ordenar os UUIDs antes do lock para evitar *deadlock*).
- Proibido saldo negativo (`422 INSUFFICIENT_MATERIAL_STOCK` em consumos/perdas; `422 NEGATIVE_STOCK_NOT_ALLOWED` ao editar/excluir compras).
- Proibido excluir material que possua movimentações (`409 MATERIAL_HAS_MOVEMENTS`).
- Sempre que `isPaid === true` em `material_entries`, `dueDate` deve ser persistido como `null`.

---

## File Structure (Stage 2)

- Create: `backend/src/modules/inventory-ledger/inventory-ledger.service.ts` & `inventory-ledger.module.ts` — Lock pessimista, cálculo de estatísticas por material (ou lote de materiais) e validação de saldo.
- Create: `backend/src/modules/inventory-ledger/inventory-ledger.service.spec.ts` — Testes unitários das fórmulas matemáticas de saldo e custo médio.
- Create: `backend/src/modules/materials/` (`materials.module.ts`, `materials.service.ts`, `materials.controller.ts`, `dto/create-material.dto.ts`, `dto/update-material.dto.ts`) — CRUD de materiais e listagem enriquecida com `stock`, `averageCost`, `stockValue`, `usedQuantity`, `lostQuantity`, `isLowStock`.
- Create: `backend/src/modules/material-entries/` (`material-entries.module.ts`, `material-entries.service.ts`, `material-entries.controller.ts`, `dto/create-material-entry.dto.ts`, `dto/update-material-entry.dto.ts`) — Compras de insumo, `toggle-paid` e trava contra saldo negativo em edição/exclusão.
- Create: `backend/src/modules/material-consumptions/` (`material-consumptions.module.ts`, `material-consumptions.service.ts`, `material-consumptions.controller.ts`, `dto/create-material-consumption.dto.ts`, `dto/update-material-consumption.dto.ts`) — Saídas para produção com congelamento de `totalCost`.
- Create: `backend/src/modules/material-losses/` (`material-losses.module.ts`, `material-losses.service.ts`, `material-losses.controller.ts`, `dto/create-material-loss.dto.ts`, `dto/update-material-loss.dto.ts`) — Aparas reaproveitáveis (`RECYCLABLE`) e perdas definitivas (`DEFINITIVE`) + KPIs do período.
- Modify: `backend/src/app.module.ts` — Registrar os novos módulos.
- Create: `backend/test/inventory.e2e-spec.ts` — Suíte E2E testando todo o ciclo de estoque, custo médio e bloqueios de saldo negativo.

---

### Task 1: `InventoryLedgerModule` e `MaterialsModule`

**Files:**
- Create: `backend/src/modules/inventory-ledger/inventory-ledger.service.ts`
- Create: `backend/src/modules/inventory-ledger/inventory-ledger.service.spec.ts`
- Create: `backend/src/modules/inventory-ledger/inventory-ledger.module.ts`
- Create: `backend/src/modules/materials/dto/create-material.dto.ts`
- Create: `backend/src/modules/materials/dto/update-material.dto.ts`
- Create: `backend/src/modules/materials/materials.service.ts`
- Create: `backend/src/modules/materials/materials.controller.ts`
- Create: `backend/src/modules/materials/materials.module.ts`

**Interfaces:**
- Consumes: `PrismaService`, `DomainException`, `toNum`, `round2`, `round3` (`src/common/utils/decimal.util.ts`)
- Produces:
  - `MaterialStats { boughtQuantity: number; boughtCost: number; usedQuantity: number; lostQuantity: number; stock: number; averageCost: number; stockValue: number }`
  - `InventoryLedgerService.lockMaterials(tx: Prisma.TransactionClient, materialIds: string[]): Promise<void>`
  - `InventoryLedgerService.getMaterialStats(client: Prisma.TransactionClient | PrismaService, materialId: string): Promise<MaterialStats>`
  - `InventoryLedgerService.getAllMaterialsStatsMap(client: Prisma.TransactionClient | PrismaService): Promise<Map<string, MaterialStats>>`
  - Endpoints `/api/v1/materials` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`)

- [ ] **Step 1: Escrever o teste unitário de cálculo puro em `inventory-ledger.service.spec.ts`**

```typescript
import { computeStatsFromAggregates } from './inventory-ledger.service';

describe('computeStatsFromAggregates', () => {
  it('computes weighted average cost including extra freight and subtracts consumptions and losses', () => {
    const stats = computeStatsFromAggregates({
      boughtQuantity: 100,
      boughtCost: 550, // e.g. 100 kg * R$ 5.00 + R$ 50.00 freight
      usedQuantity: 30,
      lostQuantity: 10,
    });

    expect(stats.stock).toBe(60);
    expect(stats.averageCost).toBe(5.5);
    expect(stats.stockValue).toBe(330);
  });

  it('returns zero average cost when nothing has been bought yet', () => {
    const stats = computeStatsFromAggregates({
      boughtQuantity: 0,
      boughtCost: 0,
      usedQuantity: 0,
      lostQuantity: 0,
    });

    expect(stats.stock).toBe(0);
    expect(stats.averageCost).toBe(0);
    expect(stats.stockValue).toBe(0);
  });
});
```

- [ ] **Step 2: Rodar o teste unitário para confirmar falha**

Run (em `backend/`): `npm test -- inventory-ledger.service.spec.ts`  
Expected: FAIL (`Cannot find module './inventory-ledger.service'`).

- [ ] **Step 3: Implementar `InventoryLedgerService` e `MaterialsModule`**

Criar `backend/src/modules/inventory-ledger/inventory-ledger.service.ts`:
```typescript
import { HttpStatus, Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainException } from '../../common/exceptions/domain.exception';
import { round2, round3, toNum } from '../../common/utils/decimal.util';
import { PrismaService } from '../../prisma/prisma.service';

export interface MaterialStats {
  boughtQuantity: number;
  boughtCost: number;
  usedQuantity: number;
  lostQuantity: number;
  stock: number;
  averageCost: number;
  stockValue: number;
}

export function computeStatsFromAggregates(raw: {
  boughtQuantity: number;
  boughtCost: number;
  usedQuantity: number;
  lostQuantity: number;
}): MaterialStats {
  const stock = round3(raw.boughtQuantity - raw.usedQuantity - raw.lostQuantity);
  const averageCost = raw.boughtQuantity > 0 ? raw.boughtCost / raw.boughtQuantity : 0;
  return {
    ...raw,
    stock,
    averageCost: Math.round((averageCost + Number.EPSILON) * 10000) / 10000,
    stockValue: round2(stock * averageCost),
  };
}

@Injectable()
export class InventoryLedgerService {
  constructor(private readonly prisma: PrismaService) {}

  async lockMaterials(tx: Prisma.TransactionClient, materialIds: string[]): Promise<void> {
    const uniqueSorted = [...new Set(materialIds)].sort();
    for (const id of uniqueSorted) {
      const rows = await tx.$queryRaw<{ id: string }[]>`
        SELECT id FROM materials WHERE id = ${id}::uuid FOR UPDATE
      `;
      if (!rows.length) {
        throw new DomainException(HttpStatus.NOT_FOUND, 'MATERIAL_NOT_FOUND', `Material ${id} not found.`);
      }
    }
  }

  async getMaterialStats(
    client: Prisma.TransactionClient | PrismaService,
    materialId: string,
  ): Promise<MaterialStats> {
    const [entries, consumptions, losses] = await Promise.all([
      client.materialEntry.findMany({
        where: { materialId },
        select: { quantity: true, unitCost: true, extraCost: true },
      }),
      client.materialConsumption.aggregate({
        where: { materialId },
        _sum: { quantity: true },
      }),
      client.materialLoss.aggregate({
        where: { materialId },
        _sum: { quantity: true },
      }),
    ]);

    let boughtQuantity = 0;
    let boughtCost = 0;
    for (const e of entries) {
      const qty = toNum(e.quantity);
      boughtQuantity += qty;
      boughtCost += qty * toNum(e.unitCost) + toNum(e.extraCost);
    }

    return computeStatsFromAggregates({
      boughtQuantity,
      boughtCost,
      usedQuantity: toNum(consumptions._sum.quantity),
      lostQuantity: toNum(losses._sum.quantity),
    });
  }

  async getAllMaterialsStatsMap(
    client: Prisma.TransactionClient | PrismaService = this.prisma,
  ): Promise<Map<string, MaterialStats>> {
    const [entries, consumptions, losses] = await Promise.all([
      client.materialEntry.findMany({
        select: { materialId: true, quantity: true, unitCost: true, extraCost: true },
      }),
      client.materialConsumption.groupBy({
        by: ['materialId'],
        _sum: { quantity: true },
      }),
      client.materialLoss.groupBy({
        by: ['materialId'],
        _sum: { quantity: true },
      }),
    ]);

    const acc = new Map<string, { boughtQuantity: number; boughtCost: number; usedQuantity: number; lostQuantity: number }>();
    const ensure = (id: string) => {
      if (!acc.has(id)) acc.set(id, { boughtQuantity: 0, boughtCost: 0, usedQuantity: 0, lostQuantity: 0 });
      return acc.get(id)!;
    };

    for (const e of entries) {
      const item = ensure(e.materialId);
      const qty = toNum(e.quantity);
      item.boughtQuantity += qty;
      item.boughtCost += qty * toNum(e.unitCost) + toNum(e.extraCost);
    }
    for (const c of consumptions) ensure(c.materialId).usedQuantity += toNum(c._sum.quantity);
    for (const l of losses) ensure(l.materialId).lostQuantity += toNum(l._sum.quantity);

    const out = new Map<string, MaterialStats>();
    for (const [id, raw] of acc.entries()) {
      out.set(id, computeStatsFromAggregates(raw));
    }
    return out;
  }
}
```

Implementar `MaterialsModule`:
- `CreateMaterialDto`: `name` (`@IsString`, `@IsNotEmpty`), `category?` (`@IsOptional`, `@IsString`), `unit?` (`@IsOptional`, `@IsString`, default `'kg'`), `minStock?` (`@IsOptional`, `@IsNumber`, `@Min(0)`), `supplier?` (`@IsOptional`, `@IsString`).
- `MaterialsService`:
  - `findAll(search?: string)`: lista materiais ordenados por `name`, anexa `stats` via `getAllMaterialsStatsMap()` e calcula `isLowStock = minStock > 0 && stats.stock <= minStock`.
  - `remove(id: string)`: verifica contagens em `materialEntry`, `materialConsumption` e `materialLoss`; se qualquer uma `> 0`, lança `DomainException(HttpStatus.CONFLICT, 'MATERIAL_HAS_MOVEMENTS', 'Cannot delete material because it already has inventory movements.')`.

- [ ] **Step 4: Rodar o teste unitário e comitar**

Run (em `backend/`): `npm test -- inventory-ledger.service.spec.ts`  
Expected: PASS.

```bash
git add backend/src/modules/inventory-ledger backend/src/modules/materials
git commit -m "feat(materials): add transactional inventory ledger service and materials CRUD"
```

---

### Task 2: `MaterialEntriesModule`, `MaterialConsumptionsModule`, `MaterialLossesModule` e Suíte E2E

**Files:**
- Create: `backend/src/modules/material-entries/dto/create-material-entry.dto.ts` & `update-material-entry.dto.ts`
- Create: `backend/src/modules/material-entries/material-entries.service.ts`, `material-entries.controller.ts`, `material-entries.module.ts`
- Create: `backend/src/modules/material-consumptions/dto/create-material-consumption.dto.ts` & `update-material-consumption.dto.ts`
- Create: `backend/src/modules/material-consumptions/material-consumptions.service.ts`, `material-consumptions.controller.ts`, `material-consumptions.module.ts`
- Create: `backend/src/modules/material-losses/dto/create-material-loss.dto.ts` & `update-material-loss.dto.ts`
- Create: `backend/src/modules/material-losses/material-losses.service.ts`, `material-losses.controller.ts`, `material-losses.module.ts`
- Modify: `backend/src/app.module.ts`
- Create: `backend/test/inventory.e2e-spec.ts`

**Interfaces:**
- Consumes: `InventoryLedgerService`, `PrismaService`, `DomainException`, `PeriodQueryDto`, `@CurrentUser()`
- Produces:
  - Endpoints `/api/v1/material-entries` (`GET`, `POST`, `PATCH /:id`, `PATCH /:id/toggle-paid`, `DELETE /:id`)
  - Endpoints `/api/v1/material-consumptions` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`)
  - Endpoints `/api/v1/material-losses` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`)

- [ ] **Step 1: Escrever o teste E2E completo de estoque e travas em `backend/test/inventory.e2e-spec.ts`**

```typescript
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, resetDatabaseAndSeedAdmin } from './setup-e2e';

describe('Materials & Transactional Inventory (E2E)', () => {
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

  it('tracks weighted average cost, blocks over-consumption, and blocks deleting entries that cause negative stock', async () => {
    const matRes = await request(app.getHttpServer())
      .post('/api/v1/materials')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Recycled LDPE', category: 'Raw Material', unit: 'kg', minStock: 25 })
      .expect(201);

    const materialId = matRes.body.id;

    // Buy 100 kg @ R$ 5.00 + R$ 50.00 freight => total R$ 550.00 (avg R$ 5.50/kg)
    const entryRes = await request(app.getHttpServer())
      .post('/api/v1/material-entries')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        materialId,
        quantity: 100,
        unitCost: 5,
        extraCost: 50,
        supplier: 'EcoPlast',
        isPaid: false,
        dueDate: '2026-12-15',
      })
      .expect(201);

    // Consume 70 kg => snapshot cost = 70 * 5.50 = 385.00; remaining stock = 30 kg
    const consRes = await request(app.getHttpServer())
      .post('/api/v1/material-consumptions')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId, quantity: 70, area: 'Extrusion 01' })
      .expect(201);

    expect(consRes.body.totalCost).toBe(385);

    // Register 10 kg recyclable loss => remaining stock = 20 kg (now <= minStock 25)
    await request(app.getHttpServer())
      .post('/api/v1/material-losses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        date: '2026-12-01',
        materialId,
        quantity: 10,
        area: 'Cutting',
        kind: 'RECYCLABLE',
        reason: 'Edge trimmings',
      })
      .expect(201);

    // Attempt to consume 25 kg when only 20 kg remain -> 422 INSUFFICIENT_MATERIAL_STOCK
    const overConsume = await request(app.getHttpServer())
      .post('/api/v1/material-consumptions')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-12-01', materialId, quantity: 25, area: 'Extrusion 01' })
      .expect(422);
    expect(overConsume.body.code).toBe('INSUFFICIENT_MATERIAL_STOCK');

    // Attempt to delete the 100 kg purchase entry while 80 kg are used/lost -> 422 NEGATIVE_STOCK_NOT_ALLOWED
    const badDelete = await request(app.getHttpServer())
      .delete(`/api/v1/material-entries/${entryRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(422);
    expect(badDelete.body.code).toBe('NEGATIVE_STOCK_NOT_ALLOWED');

    // Attempt to delete material with movements -> 409 MATERIAL_HAS_MOVEMENTS
    const matDelete = await request(app.getHttpServer())
      .delete(`/api/v1/materials/${materialId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(409);
    expect(matDelete.body.code).toBe('MATERIAL_HAS_MOVEMENTS');

    // Verify GET /materials returns enriched low-stock status
    const listRes = await request(app.getHttpServer())
      .get('/api/v1/materials')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(listRes.body[0].stock).toBe(20);
    expect(listRes.body[0].isLowStock).toBe(true);
  });
});
```

- [ ] **Step 2: Rodar `npm run test:e2e` para ver o novo teste falhar**

Run (em `backend/`): `npm run test:e2e -- inventory.e2e-spec.ts`  
Expected: FAIL (`404 Not Found` nas rotas ainda não registradas).

- [ ] **Step 3: Implementar `MaterialEntriesModule`, `MaterialConsumptionsModule`, `MaterialLossesModule` e registrar em `AppModule`**

Regras exatas nos Services:
1. **`MaterialEntriesService`:**
   - `create(dto, userId)`: dentro de `prisma.$transaction`, chama `lockMaterials(tx, [dto.materialId])`, força `dueDate = dto.isPaid ? null : parseIsoDate(dto.dueDate)` e cria a entrada retornando também `totalAmount = round2(qty * unitCost + extraCost)`.
   - `update(id, dto)`: dentro de `prisma.$transaction`, busca o registro atual, chama `lockMaterials(tx, [existing.materialId, dto.materialId ?? existing.materialId])`, aplica `tx.materialEntry.update(...)` e verifica `getMaterialStats` nos materiais afetados; se qualquer `stock < 0`, lança `DomainException(HttpStatus.UNPROCESSABLE_ENTITY, 'NEGATIVE_STOCK_NOT_ALLOWED', 'Cannot save entry because material stock would become negative.')` (o que reverte a transação automaticamente).
   - `togglePaid(id)`: inverte `isPaid` e limpa `dueDate = null` quando `isPaid` passa a `true`.
   - `remove(id)`: dentro de `prisma.$transaction`, faz lock do material, deleta o registro e confere `stats.stock < 0`; se negativo, lança `NEGATIVE_STOCK_NOT_ALLOWED`.
2. **`MaterialConsumptionsService`:**
   - `create(dto, userId)`: em `prisma.$transaction`, faz `lockMaterials(tx, [dto.materialId])`, lê `stats = await getMaterialStats(tx, dto.materialId)`. Se `dto.quantity > stats.stock`, lança `DomainException(HttpStatus.UNPROCESSABLE_ENTITY, 'INSUFFICIENT_MATERIAL_STOCK', ...)`. Grava `totalCost = round2(dto.quantity * stats.averageCost)`.
   - `update(id, dto)`: em `prisma.$transaction`, faz lock de `[existing.materialId, nextMaterialId]`. Calcula `available = stats.stock + (existing.materialId === nextMaterialId ? toNum(existing.quantity) : 0)`. Se `nextQty > available`, lança `INSUFFICIENT_MATERIAL_STOCK`. Mantém `existing.totalCost` se `materialId` e `quantity` não mudaram; caso contrário recalcula `round2(nextQty * stats.averageCost)`.
3. **`MaterialLossesService`:**
   - Mesma regra transacional de disponibilidade e `totalCost` de `MaterialConsumptionsService`, adicionando `kind: 'RECYCLABLE' | 'DEFINITIVE'` e `reason`. Na listagem `GET /material-losses`, retorna `{ items, summary: { recyclableCost, definitiveCost, totalCost } }`, ou array direto com filtros `from`, `to`, `kind`, `search` (manter padrão consistente documentado no Swagger).

- [ ] **Step 4: Executar todos os testes unitários e E2E**

Run (em `backend/`):
```bash
npm test
npm run test:e2e
```
Expected: PASS em todas as suítes (`auth-users.e2e-spec.ts` e `inventory.e2e-spec.ts`).

- [ ] **Step 5: Comitar conclusão da Stage 2**

```bash
git add backend/src backend/test
git commit -m "feat(inventory): add material entries, consumptions, losses, and negative stock guards"
```
