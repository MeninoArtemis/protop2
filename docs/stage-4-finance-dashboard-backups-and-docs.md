# Stage 4 — Finance, Payables, Dashboard, Backups & Final Docs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fechar 100% do MVP Backend implementando `expenses`, `partner-credits`, `payables`, `lookups`, `dashboard` (`summary`), `backups` (incluindo importação nativa do `banco-fabrica.json` legado do protótipo, export CSV/JSON e reset seguro) e os guias finais em `docs/backend/` para consumo pelo futuro Next.js.

**Architecture:** Módulos de domínio financeiro (`ExpensesModule`, `PartnerCreditsModule`), módulos de leitura/agregação sem tabelas próprias (`PayablesModule`, `LookupsModule`, `DashboardModule`) e módulo transacional de portabilidade de dados (`BackupsModule`). Todos operam sob `/api/v1` protegidos pelo `JwtAuthGuard` global de 1 hora.

**Tech Stack:** NestJS 11, Prisma 6, PostgreSQL 16 (`Decimal`), `class-validator`, `@nestjs/swagger`, Jest + Supertest.

## Global Constraints

- Naming 100% em inglês em módulos, rotas, DTOs, serviços e JSONs exportados (v2).
- Nenhum arquivo do protótipo estático na raiz pode ser alterado.
- `POST /api/v1/backups/import-json` e `POST /api/v1/backups/reset` NUNCA podem apagar ou sobrescrever `users` e `user_sessions` — apenas as 9 tabelas operacionais são substituídas/limpas dentro de uma única `prisma.$transaction`.
- Em `expenses`, `dueDate` deve ser salvo como `null` sempre que `isPaid === true`.

---

## File Structure (Stage 4)

- Create: `backend/src/modules/expenses/` (`expenses.module.ts`, `expenses.service.ts`, `expenses.controller.ts`, `dto/create-expense.dto.ts`, `dto/update-expense.dto.ts`, `dto/expense-query.dto.ts`) — Gastos operacionais (`OPERATIONAL`) e investimentos (`INVESTMENT`) + `toggle-paid`.
- Create: `backend/src/modules/partner-credits/` (`partner-credits.module.ts`, `partner-credits.service.ts`, `partner-credits.controller.ts`, `dto/create-partner-credit.dto.ts`, `dto/update-partner-credit.dto.ts`) — Créditos/aportes de sócios.
- Create: `backend/src/modules/payables/` (`payables.module.ts`, `payables.service.ts`, `payables.controller.ts`) — Visão unificada de contas a pagar em aberto (`material_entries` + `expenses`).
- Create: `backend/src/modules/lookups/` (`lookups.module.ts`, `lookups.service.ts`, `lookups.controller.ts`) — Listas únicas para autocompletes (`areas`, `customers`, `partners`, `expenseCategories`, `productionLines`).
- Create: `backend/src/modules/dashboard/` (`dashboard.module.ts`, `dashboard.service.ts`, `dashboard.controller.ts`) — `GET /api/v1/dashboard/summary` com KPIs financeiros/industriais, alertas de estoque mínimo e os 7 rankings.
- Create: `backend/src/modules/backups/` (`backups.module.ts`, `backups.service.ts`, `backups.controller.ts`, `legacy-import.mapper.ts`, `legacy-import.mapper.spec.ts`, `dto/reset-data.dto.ts`) — Export/Import JSON (v2 + legado v1), Export CSV e Reset protegido.
- Modify: `backend/src/app.module.ts` — Registrar todos os módulos finais.
- Create: `backend/test/finance-dashboard-backups.e2e-spec.ts` — Suíte E2E validando financeiro, contas a pagar, dashboard e migração de JSON legado.
- Create: `docs/backend/architecture.md`, `docs/backend/authentication.md`, `docs/backend/api-reference.md`, `docs/backend/legacy-migration.md` — Documentação completa de entrega para o futuro frontend em Next.js + Tailwind.

---

### Task 1: `ExpensesModule`, `PartnerCreditsModule`, `PayablesModule` e `LookupsModule`

**Files:**
- Create: `backend/src/modules/expenses/dto/create-expense.dto.ts`, `update-expense.dto.ts`, `expense-query.dto.ts`
- Create: `backend/src/modules/expenses/expenses.service.ts`, `expenses.controller.ts`, `expenses.module.ts`
- Create: `backend/src/modules/partner-credits/dto/create-partner-credit.dto.ts`, `update-partner-credit.dto.ts`
- Create: `backend/src/modules/partner-credits/partner-credits.service.ts`, `partner-credits.controller.ts`, `partner-credits.module.ts`
- Create: `backend/src/modules/payables/payables.service.ts`, `payables.controller.ts`, `payables.module.ts`
- Create: `backend/src/modules/lookups/lookups.service.ts`, `lookups.controller.ts`, `lookups.module.ts`

**Interfaces:**
- Consumes: `PrismaService`, `DomainException`, `PeriodQueryDto`, `toNum`, `round2`, `parseIsoDate`, `formatIsoDate`
- Produces:
  - Endpoints `/api/v1/expenses` (`GET`, `POST`, `PATCH /:id`, `PATCH /:id/toggle-paid`, `DELETE /:id`)
  - Endpoints `/api/v1/partner-credits` (`GET`, `POST`, `PATCH /:id`, `DELETE /:id`)
  - Endpoint `GET /api/v1/payables`
  - Endpoint `GET /api/v1/lookups`

- [ ] **Step 1: Implementar `ExpensesModule` e `PartnerCreditsModule`**

Regras em `ExpensesService`:
- `CreateExpenseDto`: `date?`, `kind` (`@IsEnum(ExpenseKind)` — `'OPERATIONAL' | 'INVESTMENT'`), `category` (`@IsString`, `@IsNotEmpty`), `description` (`@IsString`, `@IsNotEmpty`), `amount` (`@IsNumber`, `@IsPositive`), `isPaid` (`@IsBoolean`), `dueDate?`.
- Sempre que `isPaid === true`, `dueDate = null`.
- `togglePaid(id)` inverte `isPaid` e limpa `dueDate` se `isPaid` virar `true`.

Regras em `PartnerCreditsService`:
- `CreatePartnerCreditDto`: `date?`, `partnerName` (`@IsString`, default `'Partner'`), `description` (`@IsString`, `@IsNotEmpty`), `amount` (`@IsNumber`, `@IsPositive`).
- `findAll(query: PeriodQueryDto)` retorna os lançamentos filtrados + totais `{ periodTotal, allTimeTotal }`.

- [ ] **Step 2: Implementar `PayablesModule` e `LookupsModule`**

Regras em `PayablesService`:
```typescript
function computeDueStatus(dueDateStr: string | null, todayStr: string): 'OVERDUE' | 'DUE_TODAY' | 'ON_TIME' | 'NO_DUE_DATE' {
  if (!dueDateStr) return 'NO_DUE_DATE';
  if (dueDateStr < todayStr) return 'OVERDUE';
  if (dueDateStr === todayStr) return 'DUE_TODAY';
  return 'ON_TIME';
}
```
- Busca `materialEntry.findMany({ where: { isPaid: false }, include: { material: true } })` e `expense.findMany({ where: { isPaid: false } })`.
- Normaliza cada conta em `{ sourceType: 'MATERIAL_ENTRY' | 'EXPENSE', sourceId, dueDate, dueStatus, description, amount }` ordenada por `dueDate ASC NULLS LAST` e retorna `{ items, totalPayable }`.

Regras em `LookupsService`:
- Retorna listas únicas ordenadas: `areas` (união de `consumptions`, `losses`, `productions`), `customers` (`sales`), `partners` (`partnerCredits`), `expenseCategories` (categorias padrão + usadas em `expenses`) e `productionLines` (`['Line 1', 'Line 2']` + usadas em `productions`).

- [ ] **Step 3: Comitar módulos financeiros e de consulta**

```bash
git add backend/src/modules/expenses backend/src/modules/partner-credits backend/src/modules/payables backend/src/modules/lookups
git commit -m "feat(finance): add expenses, partner credits, unified payables, and lookups modules"
```

---

### Task 2: `DashboardModule`, `BackupsModule` (Novo + Legado) e Suíte E2E

**Files:**
- Create: `backend/src/modules/dashboard/dashboard.service.ts`, `dashboard.controller.ts`, `dashboard.module.ts`
- Create: `backend/src/modules/backups/legacy-import.mapper.ts` & `legacy-import.mapper.spec.ts`
- Create: `backend/src/modules/backups/dto/reset-data.dto.ts`
- Create: `backend/src/modules/backups/backups.service.ts`, `backups.controller.ts`, `backups.module.ts`
- Modify: `backend/src/app.module.ts`
- Create: `backend/test/finance-dashboard-backups.e2e-spec.ts`

**Interfaces:**
- Consumes: `InventoryLedgerService`, `PrismaService`, `DomainException`, `PeriodQueryDto`
- Produces:
  - `GET /api/v1/dashboard/summary?from=&to=`
  - `GET /api/v1/backups/export-json`
  - `POST /api/v1/backups/import-json`
  - `GET /api/v1/backups/export-csv`
  - `POST /api/v1/backups/reset`

- [ ] **Step 1: Escrever teste unitário para `legacy-import.mapper.spec.ts`**

```typescript
import { normalizeBackupPayload } from './legacy-import.mapper';

describe('normalizeBackupPayload', () => {
  it('converts legacy v1 prototype JSON (cat, mid, paid, kind portuguese, partnerCredits.val) into normalized English v2 payload', () => {
    const legacy = {
      materials: [{ id: 'm1', name: 'PEBD', cat: 'Matéria-prima', unit: 'kg', min: 50, supplier: 'Fornecedor A' }],
      entries: [{ id: 'e1', date: '2026-11-30', mid: 'm1', qty: 100, unit: 4.5, extra: 20, supplier: 'Fornecedor A', paid: false, due: '2026-12-10' }],
      consumptions: [{ id: 'c1', date: '2026-11-30', mid: 'm1', qty: 20, area: 'Extrusão 01', cost: 94 }],
      losses: [{ id: 'l1', date: '2026-11-30', mid: 'm1', qty: 5, area: 'Corte', kind: 'reaproveitavel', reason: 'Aparas', cost: 23.5 }],
      products: [{ id: 'p1', name: 'Sacola 40x50', unit: 'pct', goal: 150 }],
      productions: [{ id: 'pr1', date: '2026-11-30', line: 'Linha 1', product: 'Sacola 40x50', unit: 'pct', area: 'Corte', qty: 160, goal: 150, note: 'OK' }],
      sales: [{ id: 's1', date: '2026-11-30', product: 'Sacola 40x50', unit: 'pct', qty: 80, unitPrice: 15, discount: 0, customer: 'Mercado X', paid: true, due: '' }],
      expenses: [{ id: 'x1', date: '2026-11-30', kind: 'investimento', cat: 'Máquinas', desc: 'Troca de motor', val: 1200, paid: true, due: '' }],
      partnerCredits: [{ id: 'cr1', date: '2026-11-30', partner: 'Sócio 1', desc: 'Aporte inicial', val: 5000 }],
    };

    const normalized = normalizeBackupPayload(legacy);
    expect(normalized.materials[0].minStock).toBe(50);
    expect(normalized.losses[0].kind).toBe('RECYCLABLE');
    expect(normalized.expenses[0].kind).toBe('INVESTMENT');
    expect(normalized.partnerCredits[0].amount).toBe(5000);
    // Maps non-UUID legacy material ID 'm1' consistently to a deterministic/generated UUID across entries, consumptions, and losses
    expect(normalized.entries[0].materialId).toBe(normalized.materials[0].id);
  });
});
```

- [ ] **Step 2: Rodar `npm test -- legacy-import.mapper.spec.ts` para verificar falha**

Run (em `backend/`): `npm test -- legacy-import.mapper.spec.ts`  
Expected: FAIL (`Cannot find module './legacy-import.mapper'`).

- [ ] **Step 3: Implementar `DashboardModule`, `legacy-import.mapper.ts` e `BackupsModule`**

Regras em `DashboardService.getSummary(query: PeriodQueryDto)`:
- Calcula exatamente os indicadores definidos na Seção 5.2 da Spec:
  - `revenue` = soma líquida das vendas no período
  - `materialPurchasesSpend` = soma de `entries` no período
  - `materialConsumptionCost` = soma de `consumptions.totalCost` no período
  - `materialLossCost`, `recyclableLossCost`, `definitiveLossCost` no período
  - `operationalExpenses` (`kind = OPERATIONAL`) e `investments` (`kind = INVESTMENT`) no período
  - `factorySpend = materialConsumptionCost + materialLossCost + operationalExpenses`
  - `operationalResult = revenue - factorySpend`
  - `profitMarginPct = revenue > 0 ? round2((operationalResult / revenue) * 100) : null`
  - `partnerCreditsPeriod` = soma de `partnerCredits` no período
  - `netCashWithPartnerAndInvestments = round2(operationalResult + partnerCreditsPeriod - investments)`
  - Globais (independentes do filtro de período, iguais ao protótipo): `receivablesTotal`, `payablesTotal`, `inventoryCostValue`, `lowStockAlerts`
  - Rankings top 6 (`charts`): `productionByLine`, `productionByProduct`, `salesByProduct`, `salesByCustomer`, `lossesByReason`, `consumptionByArea`, `productionByArea`.

Regras em `BackupsService`:
- `importJson(rawPayload, userId)`: usa `normalizeBackupPayload` (que gera UUIDs válidos preservando o mapa `legacyMaterialId -> newUuid` e `legacyProductName -> newProductId`), valida que nenhum material ficará com saldo negativo e substitui as 9 tabelas operacionais em uma única `prisma.$transaction` sem tocar em `users` / `user_sessions`.
- `reset(dto: ResetDataDto)`: exige `dto.confirm === 'RESET_ALL_DATA'` (senão `400 INVALID_CONFIRMATION`) e limpa apenas as 9 tabelas operacionais em transação.
- `exportCsv()`: retorna `text/csv; charset=utf-8` com BOM `\ufeff` e separador `;`.

- [ ] **Step 4: Escrever e rodar a suíte E2E `backend/test/finance-dashboard-backups.e2e-spec.ts`**

Testar ponta a ponta:
1. Importação de um payload formato legado v1 (`banco-fabrica.json` com IDs curtos tipo `'m1'`).
2. Conferência automática de `GET /api/v1/dashboard/summary` batendo `revenue`, `factorySpend`, `operationalResult`, `netCashWithPartnerAndInvestments` e `payablesTotal`.
3. Conferência de `GET /api/v1/payables` listando compras e despesas abertas.
4. Exportação `GET /api/v1/backups/export-csv` e `GET /api/v1/backups/export-json`.
5. Execução de `POST /api/v1/backups/reset` (`{ confirm: "RESET_ALL_DATA" }`) verificando que os dados operacionais zeram mas o token/usuário admin continua logado e ativo (`GET /api/v1/auth/me` retorna `200`).

Run (em `backend/`):
```bash
npm test
npm run test:e2e
```
Expected: PASS em 100% das suítes unitárias e E2E (Stages 1 a 4).

- [ ] **Step 5: Comitar `DashboardModule` e `BackupsModule`**

```bash
git add backend/src backend/test
git commit -m "feat(dashboard,backups): add dashboard KPIs, legacy-compatible JSON/CSV backups, and E2E tests"
```

---

### Task 3: Documentação Técnica Final (`docs/backend/`) para Integração com Next.js

**Files:**
- Create: `docs/backend/architecture.md`
- Create: `docs/backend/authentication.md`
- Create: `docs/backend/api-reference.md`
- Create: `docs/backend/legacy-migration.md`

**Interfaces:**
- Consumes: Implementação completa das Stages 1–4 e especificação OpenAPI gerada em `/api/docs`.
- Produces: Pacote documental completo para guiar o desenvolvimento futuro do frontend em **Next.js (TypeScript) + Tailwind CSS**.

- [ ] **Step 1: Escrever os 4 guias técnicos em `docs/backend/`**

1. `docs/backend/architecture.md`: Como subir o ambiente (`docker compose up -d`), variáveis de `.env`, estrutura de módulos NestJS, decisões de `Decimal` e *row-level lock* de estoque, como rodar migrations/seed/testes.
2. `docs/backend/authentication.md`: Fluxo completo de login, header `Authorization: Bearer <token>`, regra de expiração rígida de 1 hora (`401 SESSION_EXPIRED`), como o futuro cliente Next.js (middleware/interceptor) deve redirecionar para `/login` ao receber `401`, e gestão de usuários.
3. `docs/backend/api-reference.md`: Catálogo completo de todos os endpoints `/api/v1/*`, query params (`from`, `to`, `search`, `kind`, `line`), exemplos reais de request/response JSON, códigos de erro de negócio (`INSUFFICIENT_MATERIAL_STOCK`, `NEGATIVE_STOCK_NOT_ALLOWED`, `MATERIAL_HAS_MOVEMENTS`, `DISCOUNT_EXCEEDS_GROSS_TOTAL`, `SESSION_EXPIRED`) e uso do Swagger em `http://localhost:3001/api/docs` (incluindo exportação de `/api/docs-json` para geração de tipos TypeScript no Next.js).
4. `docs/backend/legacy-migration.md`: Passo a passo de como pegar qualquer backup JSON salvo no protótipo atual (`banco-fabrica.json`) e importar direto via `POST /api/v1/backups/import-json` sem perda de histórico.

- [ ] **Step 2: Verificar build final de produção do backend**

Run (em `backend/`):
```bash
npm run build
npm test
npm run test:e2e
```
Expected: Compilação TypeScript limpa (`dist/` gerado sem erros) e todas as suítes verdes.

- [ ] **Step 3: Comitar documentação final**

```bash
git add docs/backend
git commit -m "docs(backend): add complete architecture, 1h auth, API reference, and Next.js integration guides"
```
