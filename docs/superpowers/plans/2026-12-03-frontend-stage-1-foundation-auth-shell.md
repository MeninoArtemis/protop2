# Frontend Stage 1 — Foundation, Atomic Design, 1h Auth & Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Subir a base isolada em `frontend/` (Next.js 15 App Router + TypeScript + Tailwind v4), portando os tokens de `style.css`, criando a biblioteca base em Atomic Design testada no Vitest, a autenticação de 1 hora em cookie `HttpOnly` via Proxy BFF e o Shell responsivo das 12 rotas com os 3 badges de alerta reais da API.

**Architecture:** Aplicação Next.js isolada em `frontend/` (mantendo os arquivos HTML/CSS/JS da raiz intocados). Route Handlers em `/api/auth/*` e `/api/backend/[...path]` guardam o JWT no cookie `HttpOnly` (`factory_session`, `maxAge=3600`) e anexam `Authorization: Bearer` no servidor. A UI segue Atomic Design estrito (`atoms` → `molecules` → `organisms` → `templates` → `app`), com TanStack Query v5 no cliente.

**Tech Stack:** Node.js 22, Next.js 15, React 19, TypeScript 5, Tailwind CSS 4, TanStack Query 5, `openapi-typescript` 7, Vitest + Testing Library (`jsdom`), Playwright.

## Global Constraints

- Naming 100% em inglês para código, pastas, arquivos, identificadores, tipos e rotas URL (`/dashboard`, `/materials`, `/material-entries`, `/material-consumptions`, `/material-losses`, `/productions`, `/sales`, `/expenses`, `/partner-credits`, `/cashflow`, `/backups`, `/audit-logs`); apenas os textos/labels visíveis ao usuário ficam em `pt-BR`.
- Nenhum arquivo do protótipo na raiz (`index.html`, `style.css`, `app.js`, `js/`, `banco-fabrica.json`) pode ser alterado.
- `atoms/` e `molecules/` são 100% apresentacionais (proibido importar `useQuery`, `useMutation` ou `apiClient`).
- O token de sessão fica apenas no cookie `HttpOnly` `factory_session` (`Max-Age=3600`, `SameSite=lax`); respostas `401` limpam o cookie e redirecionam para `/login?reason=expired` exibindo `"Sua sessão expirou. Entre novamente."`.
- Erros da API sempre passam por `translateApiError()` (nenhum código/mensagem em inglês aparece na tela).

---

## File Structure (Stage 1)

- Create: `frontend/package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `vitest.setup.ts`, `.env.example`, `.gitignore` — Configuração base do projeto.
- Create: `frontend/src/styles/globals.css` — `@import "tailwindcss"` + adaptação direta das variáveis `:root`/`[data-theme]`, classes responsivas `.tw-cards` (estendendo `nav button` para `nav a, nav button`) e `@media print` vindas do `../style.css` da raiz.
- Create: `frontend/src/types/api.d.ts` & `src/types/contracts.ts` — Schema OpenAPI gerado (`/api/docs-json`) e contratos TypeScript de request/response.
- Create: `frontend/src/lib/constants.ts`, `formatters.ts`, `sorting.ts`, `api-errors.ts` (+ `*.spec.ts`) — Utilitários puros de domínio, colação `pt-BR` e tradução de erros.
- Create: `frontend/src/components/atoms/` — `Button.tsx`, `Input.tsx`, `Select.tsx`, `Textarea.tsx`, `Label.tsx`, `Badge.tsx` (`Badge` + `TabBadge`), `Icon.tsx`, `StatusDot.tsx`, `BarTrack.tsx` (+ `atoms.spec.tsx`).
- Create: `frontend/src/providers/theme-provider.tsx` & `src/components/molecules/ThemeToggle.tsx` (+ `ThemeToggle.spec.tsx`) — Ciclo `auto` → `light` → `dark` em `localStorage['fabrica-gastos-theme']`.
- Create: `frontend/src/components/molecules/` — `FormField.tsx`, `SearchBar.tsx`, `PeriodBar.tsx`, `KpiCard.tsx`, `AlertCard.tsx`, `StatusPill.tsx`, `SortableHeader.tsx`, `MobileSortSelect.tsx`, `EmptyTableState.tsx` (+ `PeriodBar.spec.tsx`, `molecules.spec.tsx`).
- Create: `frontend/src/components/organisms/` — `DataTable.tsx` (+ `DataTable.spec.tsx`), `RankingCard.tsx` (+ `RankingCard.spec.tsx`), `LoginForm.tsx`, `AppHeader.tsx`, `MainNav.tsx` (+ `MainNav.spec.tsx`).
- Create: `frontend/src/lib/backend-proxy.ts`, `src/lib/api-client.ts` (+ `api-client.spec.ts`), `src/providers/query-provider.tsx`, `src/middleware.ts` e Route Handlers `src/app/api/auth/{login,logout,me}/route.ts` + `src/app/api/backend/[...path]/route.ts`.
- Create: `frontend/src/features/auth/use-auth.ts`, `src/features/shell/period-context.tsx`, `src/features/shell/use-shell-badges.ts`.
- Create: `frontend/src/components/templates/` (`AuthTemplate.tsx`, `AppShellTemplate.tsx`, `StagePlaceholderCard.tsx`) e rotas `src/app/layout.tsx`, `page.tsx`, `login/page.tsx`, `(protected)/layout.tsx` + as 12 `page.tsx` das abas.
- Create: `frontend/playwright.config.ts` & `frontend/e2e/stage1-auth-and-shell.spec.ts` — E2E contra NestJS + `postgres_test`.

---

### Task 1: Scaffold Next.js 15, Tokens CSS, Contratos e Utilitários Puros

**Files:**
- Create: `frontend/package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `vitest.setup.ts`, `.env.example`, `.gitignore`
- Create: `frontend/src/styles/globals.css`, `src/types/api.d.ts`, `src/types/contracts.ts`
- Create: `frontend/src/lib/constants.ts`, `formatters.ts`, `sorting.ts`, `api-errors.ts`
- Test: `frontend/src/lib/formatters.spec.ts`, `sorting.spec.ts`, `api-errors.spec.ts`

**Interfaces:**
- Produces:
  - `TABS` (12 abas com `key`, `label` em pt-BR, `href` em inglês, `stage`), `THEME_KEY = 'fabrica-gastos-theme'`, `SESSION_COOKIE_NAME = 'factory_session'`
  - `formatCurrency(v)`, `formatNumber(v)`, `formatIsoDate(d)`, `todayIso()`, `formatDate(iso)`, `getDueStatus(due, refToday?)`
  - `SortState { key: string; dir: 1 | -1 }`, `toggleSortState`, `parseSortSpec`, `sortRows<T>(list, sort, accessors)`
  - `ApiClientError(status, message, code?)`, `translateApiError(err): string`

- [ ] **Step 1: Inicializar `frontend/` e configurar CSS + Vitest**
  - Scripts em `package.json`: `dev` (`next dev --port 3000`), `build`, `start`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `test:e2e` (`playwright test`), `generate:api-types` (`openapi-typescript http://localhost:3001/api/docs-json -o src/types/api.d.ts`).
  - Copiar as regras e variáveis `:root`/`[data-theme]` de `../style.css` da raiz para `src/styles/globals.css` após `@import "tailwindcss";`, ajustando os seletores de `nav button` para `nav a, nav button` (para suportar `<Link>` do Next.js sem perder estilo) e preservando `.tw-cards` e `@media print`.
  - Configurar alias `@/* -> ./src/*` no `tsconfig.json` e `vitest.config.ts` (`environment: 'jsdom'`).

- [ ] **Step 2: Escrever testes unitários falhando (`formatters.spec.ts`, `sorting.spec.ts`, `api-errors.spec.ts`)**
  - Cobrir: `formatCurrency(1234.5)` → `'R$ 1.234,50'`, `formatNumber(1250.567)` → `'1.250,57'`, `formatDate('2026-12-03')` → `'03/12/2026'`, `getDueStatus` (`Vencida`/`neg`, `Vence hoje`/`warn`, `Em dia`/`pos`, `Sem data`/`muted`).
  - Cobrir colação natural numérica `pt-BR` em `sortRows` (`['Linha 1', 'Linha 2', 'Linha 10']`).
  - Cobrir todos os códigos da tabela de erros da Spec em `translateApiError` (`INVALID_CREDENTIALS`, `SESSION_EXPIRED`, `MATERIAL_HAS_MOVEMENTS`, `INSUFFICIENT_MATERIAL_STOCK`, `NEGATIVE_STOCK_NOT_ALLOWED`, `DISCOUNT_EXCEEDS_GROSS_TOTAL`, `PRODUCT_ALREADY_EXISTS`, HTTP `400`, HTTP `429` e fallback de rede).
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 3: Implementar `constants.ts`, `contracts.ts`, `formatters.ts`, `sorting.ts` e `api-errors.ts`**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS e `0` erros TS.

- [ ] **Step 4: Commit**
  - `git add frontend && git commit -m "feat(frontend): scaffold Next.js 15, CSS tokens, and core utilities"`

---

### Task 2: Atomic Design — `Atoms`, `Molecules` e Organismos de Dados (`DataTable`, `RankingCard`)

**Files:**
- Create: `frontend/src/components/atoms/{Button,Input,Select,Textarea,Label,Badge,Icon,StatusDot,BarTrack}.tsx`
- Create: `frontend/src/providers/theme-provider.tsx`
- Create: `frontend/src/components/molecules/{ThemeToggle,FormField,SearchBar,PeriodBar,KpiCard,AlertCard,StatusPill,SortableHeader,MobileSortSelect,EmptyTableState}.tsx`
- Create: `frontend/src/components/organisms/{DataTable,RankingCard}.tsx`
- Test: `frontend/src/components/atoms/atoms.spec.tsx`, `src/components/molecules/{ThemeToggle,PeriodBar,molecules}.spec.tsx`, `src/components/organisms/{DataTable,RankingCard}.spec.tsx`

**Interfaces:**
- Produces:
  - `Button` (`variant: 'primary' | 'secondary' | 'danger' | 'edit'` mapeado para classes `.p`, `.s`, `.x`, `.e`; `size?: 'sm' | 'md'`).
  - `Badge` (`pos | neg | warn | muted`) e `TabBadge` (`count <= 0` retorna `null`).
  - `PeriodBar` (`period: { from, to }`, `onChange`, `rightSlot?`, presets `Este mês`, `30 dias`, `Tudo`).
  - `DataTable<T>` (`columns` com `dataLabel`, `sortAccessor`, `isCardTitle`, `alignRight`, `isAction`; integra `MobileSortSelect`, `SortableHeader`, `EmptyTableState` com botão *"Limpar filtros"* e `footer` opcional).
  - `RankingCard` (ordena descendente, limita ao top 6, renderiza `BarTrack` proporcional ou `"Sem dados no período."`).

- [ ] **Step 1: Escrever testes de componentes falhando no Vitest**
  - Testar ciclo `Auto → Claro → Escuro` no `ThemeToggle` atualizando `document.documentElement.dataset.theme` e `localStorage['fabrica-gastos-theme']`.
  - Testar cálculo de datas dos botões `Este mês`, `30 dias` e `Tudo` no `PeriodBar`.
  - Testar clique de ordenação (`aria-sort="ascending" | "descending"`) e botão *"Limpar filtros"* no `DataTable`, além do top-6 no `RankingCard`.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar `Atoms`, `ThemeProvider`, `Molecules`, `DataTable` e `RankingCard` (100% puros via props)**
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add frontend/src/components frontend/src/providers/theme-provider.tsx && git commit -m "feat(frontend): add Atomic Design kit (atoms, molecules, DataTable, RankingCard)"`

---

### Task 3: BFF Auth Cookie `HttpOnly` (1h), Proxy `/api/backend/[...path]`, `middleware.ts` e `QueryProvider`

**Files:**
- Create: `frontend/src/lib/backend-proxy.ts`, `frontend/src/lib/api-client.ts`
- Create: `frontend/src/app/api/auth/{login,logout,me}/route.ts`
- Create: `frontend/src/app/api/backend/[...path]/route.ts`
- Create: `frontend/src/middleware.ts`
- Create: `frontend/src/providers/query-provider.tsx`
- Test: `frontend/src/lib/api-client.spec.ts`

**Interfaces:**
- Produces:
  - `apiFetch<T>(path, init?)` (chama `/api/backend/...`) e `authFetch<T>(path, init?, notifyUnauthorized?)` (chama `/api/auth/...`).
  - `QueryProvider` + `useSyncStatus(): { state: 'ok' | 'pending' | 'error'; text: string }` (`"API conectada"` / `"Sincronizando…"` / `"Salvo no servidor"` / `"Erro ao sincronizar"` via `useIsMutating()` + `MutationCache`).

- [ ] **Step 1: Escrever `api-client.spec.ts` falhando**
  - Verificar serialização JSON, extração de `ApiClientError(status, message, code)` e disparo do callback `unauthorizedHandler` em HTTP `401`.
  - Run: `Set-Location frontend; npm test` → Expected: FAIL.

- [ ] **Step 2: Implementar Route Handlers BFF, `middleware.ts`, `api-client.ts` e `QueryProvider`**
  - Em `POST /api/auth/login`: encaminhar credenciais para `${BACKEND_API_URL}/auth/login`; em `200`, gravar `accessToken` via `(await cookies()).set('factory_session', token, { httpOnly: true, sameSite: 'lax', maxAge: 3600, path: '/' })` e retornar `{ user, expiresAt }`.
  - Em `/api/backend/[...path]` (usando `await context.params` do Next.js 15): repassar `GET|POST|PATCH|DELETE` com `Authorization: Bearer <token>`, preservando `Content-Type` e `Content-Disposition` (para futuros CSV/JSON) e apagando o cookie se o NestJS devolver `401`.
  - Em `middleware.ts`: bloquear rotas sem `factory_session` redirecionando para `/login`; em `/login` com cookie ativo (e sem `?reason=expired`), redirecionar para `/dashboard`.
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }` → Expected: PASS.

- [ ] **Step 3: Commit**
  - `git add frontend/src/lib frontend/src/app/api frontend/src/middleware.ts frontend/src/providers/query-provider.tsx && git commit -m "feat(frontend): add 1h HttpOnly BFF auth proxy, middleware, and QueryProvider"`

---

### Task 4: Shell Autenticado (`AppHeader`, `MainNav` c/ 3 Badges), `/login`, 12 Rotas e Playwright E2E

**Files:**
- Create: `frontend/src/features/auth/use-auth.ts`, `src/features/shell/{period-context,use-shell-badges}.ts`
- Create: `frontend/src/components/organisms/{LoginForm,AppHeader,MainNav}.tsx` (+ `MainNav.spec.tsx`)
- Create: `frontend/src/components/templates/{AuthTemplate,AppShellTemplate,StagePlaceholderCard}.tsx`
- Create: `frontend/src/app/layout.tsx`, `page.tsx` (`redirect('/dashboard')`), `login/page.tsx`, `(protected)/layout.tsx` e as 12 `page.tsx` em `(protected)/{dashboard,materials,material-entries,material-consumptions,material-losses,productions,sales,expenses,partner-credits,cashflow,backups,audit-logs}/`
- Create: `frontend/playwright.config.ts`, `frontend/e2e/stage1-auth-and-shell.spec.ts`

**Interfaces:**
- Consumes: `GET /materials` (`isLowStock`) e `GET /payables/cashflow` (`flow === 'RECEIVABLE'` e `flow === 'PAYABLE'`) em `useShellBadges()`.
- Produces: Aplicação Etapa 1 completa, compilável (`next build`) e validada ponta a ponta contra o backend real.

- [ ] **Step 1: Escrever `MainNav.spec.tsx` falhando e implementar Shell + Rotas**
  - `MainNav`: link ativo com `aria-current="page"` e `.on`, botão mobile `#nav-toggle` com `aria-expanded` e renderização condicional dos 3 `TabBadge` (`materials`, `sales`, `cashflow`).
  - `RootLayout`: script inline no `<head>` lendo `fabrica-gastos-theme` antes da hidratação para evitar flash de tema.
  - `login/page.tsx`: lê `(await searchParams).reason === 'expired'` e passa `initialError="Sua sessão expirou. Entre novamente."` ao `LoginForm`.
  - Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run build }` → Expected: PASS e build de produção limpo.

- [ ] **Step 2: Configurar Playwright (`3100` front + `3101` NestJS em `postgres_test:5433`) e rodar E2E**
  - Testar em `e2e/stage1-auth-and-shell.spec.ts` (resetando dados via `POST /backups/reset` no `beforeEach`):
    1. Redirecionamento anônimo `/dashboard → /login` e erro em pt-BR para senha incorreta.
    2. Login válido exibindo `Factory Admin`, `"API conectada"` e os **3 badges reais** após criar 1 material abaixo do mínimo, 1 despesa em aberto e 1 venda em aberto na API.
    3. Navegação desktop + menu mobile (`390x844`) pelas rotas e revogação de sessão no botão `Sair`.
    4. Cookie inválido/expirado redirecionando para `/login?reason=expired` com alerta em pt-BR.
  - Run: `docker compose up -d postgres_test; Set-Location frontend; npx playwright install chromium; npm run test:e2e`
  - Expected: Todos os testes E2E passando e `git status --short index.html style.css app.js js` vazio.

- [ ] **Step 3: Commit**
  - `git add frontend && git commit -m "feat(frontend): complete Stage 1 shell, 12 routes, live badges, and E2E suite"`
