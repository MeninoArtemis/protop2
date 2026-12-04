# Frontend Stage 4 — Finance, Dashboard, Backups, Audit & Cutover Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Concluir 100% das 12 abas implementando `/expenses`, `/partner-credits`, `/cashflow`, `/dashboard` (12 KPIs, 2 alertas, 8 rankings e impressão PDF), `/backups` (CSV, JSON v2/legado, migração de `localStorage` e reset) e `/audit-logs`, validando paridade total sobre o `banco-fabrica.json` antes do cutover.

**Architecture:** Hooks em `src/features/finance/`, `dashboard/`, `backups/` e `audit/` conectam os endpoints restantes da API (`/expenses`, `/partner-credits`, `/payables/cashflow`, `/dashboard/summary`, `/backups/*` e `/audit-logs`). O `Painel` combina `/dashboard/summary` com `/payables/cashflow` e `/productions` para preservar 100% dos 12 KPIs, o alerta de títulos vencidos e o 8º gráfico (*"Atingimento de metas por produto"*).

**Tech Stack:** Next.js 15, React 19, TypeScript 5, TanStack Query 5, Vitest + Testing Library, Playwright.

## Global Constraints

- Naming 100% em inglês em código, rotas e arquivos; apenas textos visíveis ao operador em `pt-BR`.
- Durante as Tasks 1 a 3, nenhum arquivo do protótipo na raiz é modificado, permitindo comparação visual lado a lado antes do cutover na Task 4.
- Na aba `/backups`, a prévia de importação JSON deve validar formato, referências de material, estoque não-negativo e descontos antes de pedir confirmação e chamar `POST /backups/import-json` (limite 25 MB).
- O botão *"Apagar todos os dados"* exige dupla confirmação e envia `{ confirm: "RESET_ALL_DATA" }` para `POST /backups/reset`, preservando a sessão do usuário logado.

---

## File Structure (Stage 4)

- Modify: `frontend/src/types/contracts.ts` — Contratos `ExpenseDto`, `PartnerCreditsResponseDto`, `DashboardSummaryDto`, `BackupImportResponseDto` e `AuditLogDto`.
- Create: `frontend/src/features/finance/use-finance-queries.ts` — Queries e mutações para despesas, créditos de sócio, fluxo de caixa e baixa unificada (`toggle-paid` em entradas, despesas e vendas).
- Create: `frontend/src/components/organisms/finance/{ExpenseForm,PartnerCreditForm}.tsx` — Formulários de despesas/investimentos e aportes de sócio.
- Create: `frontend/src/features/dashboard/use-dashboard-data.ts` & `dashboard-math.ts` (+ `dashboard-math.spec.ts`) — Composição do Painel (incluindo vencidos e 8º ranking de metas).
- Create: `frontend/src/features/backups/backup-validator.ts` (+ `backup-validator.spec.ts`) & `use-backups.ts` — Validador pré-importação (compatível com JSON v1 legado e v2), download CSV/JSON, migração do `localStorage['fabrica-gastos-v1']` e reset.
- Create: `frontend/src/features/audit/use-audit-logs.ts` — Consulta paginada/filtrada de `/audit-logs` (`limit=200`, `entity`, `from`, `to`).
- Modify: `frontend/src/app/(protected)/{expenses,partner-credits,cashflow,dashboard,backups,audit-logs}/page.tsx` — Implementação final das 6 abas restantes.
- Create: `frontend/e2e/stage4-full-parity.spec.ts` — Suíte E2E de paridade importando `banco-fabrica.json` e validando todas as abas.
- Modify (Task 4 — Cutover): `docker-compose.yml`, `docker-compose.prod.yml`, `frontend/Dockerfile` e atualização de `docs/backend/frontend-integration.md`.

---

### Task 1: Financeiro e Fluxo de Caixa (`/expenses`, `/partner-credits` e `/cashflow`)

**Files:**
- Modify: `frontend/src/types/contracts.ts`
- Create: `frontend/src/features/finance/use-finance-queries.ts`
- Create: `frontend/src/components/organisms/finance/{ExpenseForm,PartnerCreditForm}.tsx`
- Modify: `frontend/src/app/(protected)/{expenses,partner-credits,cashflow}/page.tsx`

**Interfaces:**
- Regras de Paridade:
  - **`/expenses`:** 3 KPIs (`Gastos operacionais`, `Investimentos` `.warn`, `Total no período`), categorias padrão de `despesas.js` + `useLookups().expenseCategories`, filtro por tipo (`Todos`, `Operacionais`, `Investimentos`), trava `Pago? ↔ Vencimento`, tabela ordenável + `tfoot`.
  - **`/partner-credits`:** 2 KPIs (`Crédito de sócio (período)` `.pos` e `Total acumulado (todos os períodos)` vindos de `GET /partner-credits`), autocomplete de sócios (`useLookups().partners`), tabela ordenável + `tfoot`.
  - **`/cashflow`:** Consome `GET /payables/cashflow?from=&to=`; 3 KPIs (`Saídas previstas` `.neg`, `Entradas previstas` `.pos`, `Saldo previsto`), `AlertCard` de lançamentos vencidos, filtro de fluxo (`Tudo`, `A pagar`, `A receber`), ordenação default por vencimento (`due:1`), botão de ação `Marcar pago` / `Marcar recebido` disparando `PATCH /{material-entries|expenses|sales}/:id/toggle-paid` e rodapé `Saldo líquido previsto`.

- [ ] **Step 1: Implementar contratos, hooks financeiros e páginas `/expenses`, `/partner-credits` e `/cashflow`**
  - Garantir que `togglePaid` em `/cashflow` invalide `['payables']`, `['expenses']`, `['material-entries']`, `['sales']` e `['dashboard']`.
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 2: Commit**
  - `git add frontend/src/types/contracts.ts frontend/src/features/finance frontend/src/components/organisms/finance frontend/src/app/\(protected\)/{expenses,partner-credits,cashflow} && git commit -m "feat(finance): implement /expenses, /partner-credits, and /cashflow pages"`

---

### Task 2: Painel Executivo (`/dashboard`) e Histórico de Auditoria (`/audit-logs`)

**Files:**
- Create: `frontend/src/features/dashboard/{dashboard-math,use-dashboard-data}.ts`
- Create: `frontend/src/features/audit/use-audit-logs.ts`
- Modify: `frontend/src/app/(protected)/{dashboard,audit-logs}/page.tsx`
- Test: `frontend/src/features/dashboard/dashboard-math.spec.ts`

**Interfaces:**
- Regras de Paridade:
  - **`/dashboard`:** `PeriodBar` com botão à direita `"Imprimir / Salvar PDF"` (`window.print()`); os **12 `KpiCard`** na ordem exata de `painel.js` (incluindo contagens de vendas/aportes nos subtítulos, `% de perda sobre consumo` e `margem sobre vendas`); `AlertCard` amarelo de estoque mínimo; `AlertCard` vermelho (`alert-danger`) de cobranças/pagamentos vencidos com link `"Abrir fluxo de caixa"` → `/cashflow`; e os **8 `RankingCard`** (os 7 de `/dashboard/summary` + *"Atingimento de metas por produto"* calculado em `dashboard-math.ts`).
  - **`/audit-logs`:** `PeriodBar`, filtro de `Área` (`AUDIT_ENTITIES` de `auditoria.js`, incluindo `Usuários` e `Backups`), `SearchBar` textual local e cards `.audit-row` exibindo ação traduzida (`Cadastro`, `Edição`, `Exclusão`, `Pagamento atualizado`, `Importação de backup`, `Limpeza de dados`), autor, data/hora `pt-BR` e `<details>` expansível com JSON de `changes`.

- [ ] **Step 1: Escrever `dashboard-math.spec.ts` falhando**
  - Testar agregação de `goalAttainment` por `produto (unidade)`, cálculo dos subtítulos de margem/`% perda` e resumo de títulos vencidos (`overduePayables` e `overdueReceivables`).
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar `dashboard-math.ts`, hooks e páginas `/dashboard` e `/audit-logs`**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add frontend/src/features/{dashboard,audit} frontend/src/app/\(protected\)/{dashboard,audit-logs} && git commit -m "feat(dashboard,audit): implement 12-KPI /dashboard with PDF print and /audit-logs"`

---

### Task 3: Planilha e Backup (`/backups`) + Validador de Importação JSON

**Files:**
- Create: `frontend/src/features/backups/{backup-validator,use-backups}.ts`
- Modify: `frontend/src/app/(protected)/backups/page.tsx`
- Test: `frontend/src/features/backups/backup-validator.spec.ts`

**Interfaces:**
- Regras de Paridade:
  - **Exportação:** Botões *"Exportar planilha (CSV / Excel)"* (`GET /api/backend/backups/export-csv` baixando `gastos-fabrica-YYYY-MM-DD.csv`) e *"Exportar backup (JSON)"* (`GET /api/backend/backups/export-json` baixando `backup-fabrica-YYYY-MM-DD.json`).
  - **Importação & Prévia (`validateBackupJson`):** Rejeita arquivos `> 25 MB`, valida seções, referências `materialId || mid`, saldo resultante `>= 0` e `discount <= qty * unitPrice` (aceitando tanto JSON v1 legado quanto v2), gera texto de prévia por coleção e, após `confirm()`, envia a `POST /api/backend/backups/import-json` invalidando todo o `QueryClient`.
  - **Migração do navegador:** Botão *"Migrar dados deste navegador"* lê `localStorage.getItem('fabrica-gastos-v1')`, valida via `validateBackupJson` e importa na API.
  - **Danger Zone (`.danger-zone`):** Botão *"Apagar todos os dados"* com dupla confirmação chamando `POST /api/backend/backups/reset` (`{ confirm: 'RESET_ALL_DATA' }`).

- [ ] **Step 1: Escrever `backup-validator.spec.ts` falhando**
  - Testar aceitação do `banco-fabrica.json` legado (chaves `mid`, `qty`, `val`), rejeição de material inexistente, rejeição de estoque resultante negativo e rejeição de desconto maior que venda bruta.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar `backup-validator.ts`, `use-backups.ts` e página `/backups`**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run build }` → Expected: PASS e build limpo.

- [ ] **Step 3: Commit**
  - `git add frontend/src/features/backups frontend/src/app/\(protected\)/backups && git commit -m "feat(backups): implement /backups CSV/JSON export, validated import, and reset"`

---

### Task 4: Suíte E2E de Paridade Completa (`banco-fabrica.json`), Dockerização e Cutover

**Files:**
- Create: `frontend/e2e/stage4-full-parity.spec.ts`
- Create: `frontend/Dockerfile`
- Modify: `docker-compose.yml`, `docker-compose.prod.yml`, `docs/backend/frontend-integration.md`

- [ ] **Step 1: Escrever e rodar `e2e/stage4-full-parity.spec.ts` no Playwright**
  - Testar:
    1. Importar um snapshot completo (com materiais, entradas, consumos, perdas, produtos, produções, vendas abertas/pagas, despesas, investimentos e créditos de sócio) pela tela `/backups`.
    2. Navegar ao `/dashboard` e validar que todos os KPIs (`Faturamento`, `Gasto da fábrica`, `Resultado operacional`, `Saldo em estoque`, `Contas a pagar`, `Contas a receber`), alertas e rankings batem exatamente com os valores esperados.
    3. Testar baixa de título em `/cashflow`, conferindo atualização imediata dos badges do menu e registro correspondente na aba `/audit-logs`.
    4. Testar download de CSV/JSON e limpeza total em *"Apagar todos os dados"*, confirmando que os KPIs zeram e o usuário permanece autenticado.
  - Run: `Set-Location frontend; npm run test:e2e` → Expected: 100% das suítes E2E (Stages 1 a 4) verdes.

- [ ] **Step 2: Criar `frontend/Dockerfile`, integrar no `docker-compose.yml` e atualizar documentação**
  - Adicionar container `frontend` (Node 22 Alpine build standalone Next.js na porta `3000` com `BACKEND_API_URL=http://api:3001/api/v1`) no `docker-compose.yml` e `docker-compose.prod.yml`, atualizando `docs/backend/frontend-integration.md`.
  - *(Opcional mediante confirmação final do usuário no encerramento)*: arquivar ou remover os arquivos estáticos legados da raiz (`index.html`, `style.css`, `app.js`, `js/`).

- [ ] **Step 3: Commit final**
  - `git add frontend docker-compose.yml docker-compose.prod.yml docs/backend/frontend-integration.md && git commit -m "feat(frontend): add full parity E2E suite, Docker setup, and complete Next.js migration"`
