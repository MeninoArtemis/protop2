# Frontend Stage 2 — Raw Materials & Transactional Inventory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar com paridade 1:1 as 4 abas do ciclo de matéria-prima (`/materials`, `/material-entries`, `/material-consumptions` e `/material-losses`) conectadas aos endpoints transacionais da API NestJS, com previews em tempo real nos formulários, travas contra saldo negativo e invalidação automática dos badges do menu.

**Architecture:** Hooks TanStack Query em `src/features/inventory/` consomem `/materials`, `/material-entries`, `/material-consumptions`, `/material-losses` e `/lookups`. As telas compõem os blocos do Atomic Design da Stage 1 (`PeriodBar`, `SearchBar`, `KpiCard`, `DataTable`, `FormField`) adicionando moléculas/organismos específicos de formulário com preview instantâneo e guarda quando não há materiais cadastrados.

**Tech Stack:** Next.js 15, React 19, TypeScript 5, TanStack Query 5, Vitest + Testing Library, Playwright.

## Global Constraints

- Naming 100% em inglês em código, rotas e arquivos; apenas textos visíveis ao operador em `pt-BR`.
- Nenhum arquivo do protótipo na raiz pode ser alterado.
- Respeitar as fronteiras do Atomic Design (`atoms`/`molecules` puros; busca/mutação restrita a `features/` e `app/`).
- Nas abas `/material-entries`, `/material-consumptions` e `/material-losses`, quando `materials.length === 0`, exibir o card vazio orientando o usuário com o botão *"Ir para Estoque materiais"* (`/materials`), idêntico ao protótipo.
- Toda mutação bem-sucedida deve invalidar `['materials']` e `['payables', 'cashflow', 'all']` para manter saldos, custos médios e badges do `MainNav` sincronizados instantaneamente.

---

## File Structure (Stage 2)

- Modify: `frontend/src/types/contracts.ts` — Adicionar contratos de `MaterialEntryDto`, `MaterialConsumptionDto`, `MaterialLossDto` e `LookupsDto`.
- Create: `frontend/src/features/inventory/inventory-math.ts` & `inventory-math.spec.ts` — Cálculos puros dos previews de formulário (`calcEntryPreview`, `calcConsumptionPreview`, `calcLossPreview`).
- Create: `frontend/src/features/inventory/use-inventory-queries.ts` — Queries e mutações TanStack Query para materiais, entradas, consumos, perdas e lookups (`areas`).
- Create: `frontend/src/components/molecules/EmptyMaterialsGuard.tsx` — Card vazio com link para `/materials` quando não há insumos cadastrados.
- Create: `frontend/src/components/molecules/FormPreviewBox.tsx` — Caixa `.prev` padronizada para prévias numéricas dos formulários.
- Create: `frontend/src/components/organisms/inventory/` — `MaterialForm.tsx`, `EntryForm.tsx`, `ConsumptionForm.tsx`, `LossForm.tsx` (+ `inventory-forms.spec.tsx`).
- Modify: `frontend/src/app/(protected)/{materials,material-entries,material-consumptions,material-losses}/page.tsx` — Implementação completa das 4 páginas.
- Create: `frontend/e2e/stage2-inventory.spec.ts` — Suíte Playwright E2E de paridade do ciclo de estoque.

---

### Task 1: Contratos de Estoque, Cálculos Puros de Preview e Hooks TanStack Query

**Files:**
- Modify: `frontend/src/types/contracts.ts`
- Create: `frontend/src/features/inventory/inventory-math.ts`
- Create: `frontend/src/features/inventory/use-inventory-queries.ts`
- Test: `frontend/src/features/inventory/inventory-math.spec.ts`

**Interfaces:**
- Consumes: `apiFetch` (`@/lib/api-client`), `MATERIALS_QUERY_KEY`, `CASHFLOW_BADGES_QUERY_KEY` (`@/features/shell/use-shell-badges`).
- Produces:
  - `calcEntryPreview(qty, unitCost, extraCost)`: `{ total, effectiveUnitCost }`.
  - `calcConsumptionPreview(qty, currentStock, avgCost, editingSameMaterialQty?)`: `{ availableStock, estimatedCost, remainingStock }`.
  - `calcLossPreview(qty, currentStock, avgCost, editingSameMaterialQty?)`: `{ availableStock, estimatedCost }`.
  - Hooks: `useMaterials()`, `useMaterialMutations()`, `useMaterialEntries(period)`, `useMaterialConsumptions(period)`, `useMaterialLosses(period)`, `useLookups()`.

- [ ] **Step 1: Escrever `inventory-math.spec.ts` falhando**
  - Testar `calcEntryPreview(100, 4.5, 20)` → `{ total: 470, effectiveUnitCost: 4.7 }`.
  - Testar `calcConsumptionPreview` na criação vs na edição do mesmo material (devolvendo virtualmente `editing.quantity` ao saldo disponível antes de subtrair a nova quantidade, exatamente como `consumo.js`).
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar contratos, `inventory-math.ts` e `use-inventory-queries.ts`**
  - Em todas as mutações (`create`, `update`, `remove`), invalidar `['materials']`, a coleção modificada e `['payables', 'cashflow', 'all']`.
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add frontend/src/types/contracts.ts frontend/src/features/inventory && git commit -m "feat(inventory): add contracts, preview math, and TanStack Query hooks"`

---

### Task 2: Abas `/materials` e `/material-entries` (Materiais e Compras)

**Files:**
- Create: `frontend/src/components/molecules/{EmptyMaterialsGuard,FormPreviewBox}.tsx`
- Create: `frontend/src/components/organisms/inventory/{MaterialForm,EntryForm}.tsx`
- Modify: `frontend/src/app/(protected)/{materials,material-entries}/page.tsx`
- Test: `frontend/src/components/organisms/inventory/inventory-forms.spec.tsx`

**Interfaces:**
- Regras de Paridade:
  - **`/materials`:** Formulário criar/editar (`name`, `category`, `unit` default `'kg'`, `minStock` default `0`, `supplier`); tabela ordenável com colunas `Material`, `Categoria`, `Saldo atual`, `Perda acum.`, `Custo médio`, `Valor estoque`, `Status` (`Baixo` `neg` quando `isLowStock` senão `OK` `pos`), rodapé somando `stockValue` dos itens filtrados e bloqueio amigável ao tentar excluir material com movimentações (`409 MATERIAL_HAS_MOVEMENTS`).
  - **`/material-entries`:** Ao trocar o material selecionado na criação, pré-preencher `supplier` com `material.supplier`; ao marcar `Pago? = Sim`, limpar e desabilitar o campo `Vencimento`; exibir `FormPreviewBox` (`Total da compra` + `Custo efetivo unitário`); tabela com `PeriodBar`, `SearchBar`, `MobileSortSelect` e `tfoot` (`Qtd total` + `Gasto total`).

- [ ] **Step 1: Escrever testes em `inventory-forms.spec.tsx` falhando**
  - Testar que `EntryForm` preenche o fornecedor padrão ao trocar de material, atualiza o preview em tempo real e desabilita/limpa `Vencimento` quando `Pago?` muda para `Sim`.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar moléculas, `MaterialForm`, `EntryForm` e páginas `/materials` e `/material-entries`**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add frontend/src/components frontend/src/app/\(protected\)/materials frontend/src/app/\(protected\)/material-entries && git commit -m "feat(inventory): implement /materials and /material-entries pages with 1:1 parity"`

---

### Task 3: Abas `/material-consumptions` e `/material-losses` + Suíte E2E de Estoque

**Files:**
- Create: `frontend/src/components/organisms/inventory/{ConsumptionForm,LossForm}.tsx`
- Modify: `frontend/src/app/(protected)/{material-consumptions,material-losses}/page.tsx`
- Modify: `frontend/src/components/organisms/inventory/inventory-forms.spec.tsx`
- Create: `frontend/e2e/stage2-inventory.spec.ts`

**Interfaces:**
- Regras de Paridade:
  - **`/material-consumptions`:** Autocomplete `<datalist>` de setores (`useLookups().areas`), preview em tempo real mostrando `Custo médio`, `Custo estimado` e `Saldo restante` (em vermelho `.neg` se `< 0`), validação local e via API impedindo baixar acima do saldo disponível (`INSUFFICIENT_MATERIAL_STOCK`), tabela ordenável + `tfoot` (`Qtd total` e `Custo total`).
  - **`/material-losses`:** 3 `KpiCard` no topo (`Total aparas e perdas`, `Aparas reaproveitáveis` em `.warn`, `Perda definitiva` em `.neg`), seletor de tipo (`RECYCLABLE` ↔ *"Apara reaproveitável"* / `DEFINITIVE` ↔ *"Perda definitiva"*), preview dinâmico mudando rótulo conforme o tipo, tabela com badges e `tfoot`.

- [ ] **Step 1: Adicionar testes de `ConsumptionForm` e `LossForm` em `inventory-forms.spec.tsx`**
  - Verificar alerta de saldo insuficiente antes do envio e mudança do texto do preview entre apara reaproveitável e perda definitiva.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar `ConsumptionForm`, `LossForm` e páginas `/material-consumptions` e `/material-losses`**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run build }` → Expected: PASS e build limpo.

- [ ] **Step 3: Escrever e executar `e2e/stage2-inventory.spec.ts` no Playwright**
  - Fluxo completo: tentar abrir `/material-entries` sem material (ver guarda) → cadastrar `PEBD` (`minStock: 50`) em `/materials` → lançar compra de `100 kg` a `R$ 4,50` + `R$ 20,00` frete a pagar em `/material-entries` (verificar custo médio `R$ 4,70` e badge de contas) → consumir `60 kg` em `/material-consumptions` (saldo cai para `40 kg` disparando badge `1` em `Estoque materiais`) → tentar consumir `50 kg` e validar bloqueio de saldo insuficiente → lançar `5 kg` de apara em `/material-losses` e conferir KPIs → tentar excluir `PEBD` em `/materials` e validar mensagem de bloqueio por movimentações.
  - Run: `Set-Location frontend; npm run test:e2e` → Expected: PASS em Stage 1 e Stage 2.

- [ ] **Step 4: Commit**
  - `git add frontend && git commit -m "feat(inventory): implement /material-consumptions, /material-losses, and Stage 2 E2E suite"`
