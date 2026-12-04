# Frontend Stage 3 — Production, Catalog & Sales Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar com paridade 1:1 as abas `/productions` (lotes por linha, KPIs multi-unidade, saldo acabado, custo unitário por setor e catálogo de produtos com cascata de renomeação) e `/sales` (faturamento, descontos, prévia de saldo acabado e baixa rápida de recebíveis).

**Architecture:** Hooks em `src/features/commercial/` integram `/products`, `/productions`, `/productions/finished-stock`, `/productions/unit-costs`, `/sales` e `/lookups`. Funções puras agregam quantidades e metas separadas por unidade (`635 pct · 120 kg`, nunca somando unidades distintas), mantendo fidelidade matemática exata com `producao.js` e `vendas.js`.

**Tech Stack:** Next.js 15, React 19, TypeScript 5, TanStack Query 5, Vitest + Testing Library, Playwright.

## Global Constraints

- Naming 100% em inglês em código, rotas e arquivos; apenas textos visíveis ao operador em `pt-BR`.
- Nenhum arquivo do protótipo na raiz pode ser alterado.
- Unidades diferentes (`pct`, `kg`, `fardo`, `un`) **nunca** se somam entre si nos KPIs ou rodapés: usar formatação multi-unidade (`"160 pct · 50 kg"`).
- Ao renomear um produto cadastrado em `/productions` (`PATCH /products/:id`), invalidar `['products']`, `['productions']`, `['finished-stock']` e `['sales']` para refletir a cascata imediatamente em todas as tabelas.
- Em `/sales`, validar no formulário e via API que `discount <= quantity * unitPrice` e sincronizar `Situação` (`Recebido` limpa e trava `Vencimento`).

---

## File Structure (Stage 3)

- Modify: `frontend/src/types/contracts.ts` — Contratos `ProductDto`, `ProductionDto`, `FinishedStockItemDto`, `AreaUnitCostDto` e `SaleDto`.
- Create: `frontend/src/features/commercial/production-sales-math.ts` & `production-sales-math.spec.ts` — `unitTotals`, `unitGoals`, `goalsText`, `attainText`, `goalPct`, `calcSalePreview`.
- Create: `frontend/src/features/commercial/use-commercial-queries.ts` — Queries e mutações para produtos, produções, saldo acabado, custo unitário e vendas (incluindo `PATCH /sales/:id/toggle-paid`).
- Create: `frontend/src/components/organisms/commercial/` — `ProductionForm.tsx`, `ProductCatalogSection.tsx`, `FinishedStockTable.tsx`, `UnitCostTable.tsx`, `SaleForm.tsx` (+ `commercial-forms.spec.tsx`).
- Modify: `frontend/src/app/(protected)/{productions,sales}/page.tsx` — Implementação completa das 2 abas.
- Create: `frontend/e2e/stage3-production-sales.spec.ts` — Suíte Playwright E2E de produção, catálogo e vendas.

---

### Task 1: Contratos, Matemática Multi-Unidade (`production-sales-math`) e Hooks

**Files:**
- Modify: `frontend/src/types/contracts.ts`
- Create: `frontend/src/features/commercial/production-sales-math.ts`
- Create: `frontend/src/features/commercial/use-commercial-queries.ts`
- Test: `frontend/src/features/commercial/production-sales-math.spec.ts`

**Interfaces:**
- Produces:
  - `unitTotals(items, getUnit, getQty): string` (ex.: `'160 pct · 50 kg'` ou `'0'`).
  - `unitGoals(items)`, `goalsText(goalsMap)`, `attainText(goalsMap)`, `goalPct(qty, goal): number | null`.
  - `calcSalePreview({ qty, unitPrice, discount, finishedStock, editingSameProductQty })`: `{ gross, total, netUnit, availableFinished }`.
  - Hooks: `useProducts()`, `useProductions(period)`, `useFinishedStock()`, `useAreaUnitCosts(period)`, `useSales(period)` e respectivas mutações.

- [ ] **Step 1: Escrever `production-sales-math.spec.ts` falhando**
  - Testar que `unitTotals` mantém unidades separadas (`pct` vs `kg`), que `attainText` exibe `'107%'` quando há 1 unidade com meta ou `'100% pct · 80% kg'` quando há múltiplas, e que `calcSalePreview` calcula desconto, valor líquido unitário e saldo acabado disponível.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar contratos, `production-sales-math.ts` e `use-commercial-queries.ts`**
  - Garantir invalidação cruzada (`['finished-stock']`, `['unit-costs']`, `['payables', 'cashflow', 'all']`) nas mutações de produção, produto e venda.
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add frontend/src/types/contracts.ts frontend/src/features/commercial && git commit -m "feat(commercial): add multi-unit math utilities, contracts, and query hooks"`

---

### Task 2: Aba `/productions` (Lotes, Filtro por Linha, Saldo Acabado, Custo/Unid e Catálogo)

**Files:**
- Create: `frontend/src/components/organisms/commercial/{ProductionForm,FinishedStockTable,UnitCostTable,ProductCatalogSection}.tsx`
- Modify: `frontend/src/app/(protected)/productions/page.tsx`
- Test: `frontend/src/components/organisms/commercial/commercial-forms.spec.tsx`

**Interfaces:**
- Regras de Paridade:
  - **6 KPIs no topo:** `Total produzido`, `Produção Linha 1` (`.pos` + `% meta`), `Produção Linha 2` (`.warn` + `% meta`), `Custo de material / unidade` (mostra valor quando há 1 única unidade e consumo > 0, senão subtítulo contextual idêntico a `producao.js`), `Meta do período` e `Atingimento da meta`.
  - **`ProductionForm`:** Ao selecionar produto cadastrado no `<datalist>`, preencher automaticamente `Unidade` e `Meta padrão` (apenas se o usuário ainda não digitou meta manual); preview mostrando `% da meta` e `Diferença (+ / -)`.
  - **Filtro de Linha (`Todas`, `Linha 1`, `Linha 2`) + `SearchBar` + `DataTable` de lotes** com badges de `% da meta` (`>= 100%` `pos`, `>= 80%` `warn`, `< 80%` `neg`).
  - **3 seções inferiores (`<h2 className="sec">`):** `FinishedStockTable` (`Disponível` / `Zerado` / `Acima do produzido`), `UnitCostTable` (consumo × produção por setor) e `ProductCatalogSection` (CRUD de produtos com bloqueio de duplicidade `PRODUCT_ALREADY_EXISTS`).

- [ ] **Step 1: Escrever testes de `ProductionForm` em `commercial-forms.spec.tsx` falhando**
  - Testar preenchimento automático de unidade e meta padrão ao escolher produto do catálogo, preservando meta caso o operador já tenha editado manualmente.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar organismos e página `/productions`**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add frontend/src/components/organisms/commercial frontend/src/app/\(protected\)/productions && git commit -m "feat(production): implement /productions page with catalog, finished stock, and unit costs"`

---

### Task 3: Aba `/sales` e Suíte E2E de Produção & Vendas

**Files:**
- Create: `frontend/src/components/organisms/commercial/SaleForm.tsx`
- Modify: `frontend/src/app/(protected)/sales/page.tsx`
- Modify: `frontend/src/components/organisms/commercial/commercial-forms.spec.tsx`
- Create: `frontend/e2e/stage3-production-sales.spec.ts`

**Interfaces:**
- Regras de Paridade:
  - **4 KPIs no topo:** `Faturamento (período)` (`main`, `.pos`), `Recebido no período`, `A receber (período)` e `Total a receber (geral)` (independente do filtro de período, igual a `vendas.js`).
  - **`SaleForm`:** Autocompletes de produtos e clientes (`useLookups().customers`), auto-preenchimento de unidade ao selecionar produto, preview com `Total da venda`, `Desconto`, `Valor líquido unitário` e `Saldo acabado` colorido, bloqueio para `discount > qty * unitPrice`, sincronização `Recebido` ↔ `Vencimento`.
  - **Tabela de vendas:** Badge de situação (`Recebido` `pos`, ou `A receber (DD/MM/AAAA)` colorido via `dueStatus`), botão rápido `Receber` (`PATCH /sales/:id/toggle-paid`) apenas para vendas em aberto, `Editar`, `Excluir` e `tfoot` (`Qtd total`, `Desconto total`, `Total vendas`).

- [ ] **Step 1: Adicionar testes de `SaleForm` em `commercial-forms.spec.tsx`**
  - Validar bloqueio quando desconto supera o valor bruto, preview de saldo acabado e desabilitação do vencimento quando `Recebido`.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar `SaleForm` e página `/sales`**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run build }` → Expected: PASS e build limpo.

- [ ] **Step 3: Escrever e executar `e2e/stage3-production-sales.spec.ts` no Playwright**
  - Fluxo completo: cadastrar produto `Sacola 40x50` (`pct`, meta `150`) → registrar lote de `160 pct` na `Linha 1` (conferir auto-preenchimento de meta e atingimento `107%`) → conferir `Saldo acabado: 160 pct (Disponível)` → registrar venda de `60 pct` a `R$ 15,00` com desconto `R$ 50,00` (`A receber`, conferir total `R$ 850,00`, badge `1` em `Vendas` e saldo acabado `100 pct`) → clicar em `Receber` na tabela (badge zera e situação vira `Recebido`) → renomear produto para `Sacola 40x50 Reforçada` e confirmar cascata na venda e na produção.
  - Run: `Set-Location frontend; npm run test:e2e` → Expected: PASS em Stages 1, 2 e 3.

- [ ] **Step 4: Commit**
  - `git add frontend && git commit -m "feat(sales): implement /sales page and Stage 3 E2E parity suite"`
