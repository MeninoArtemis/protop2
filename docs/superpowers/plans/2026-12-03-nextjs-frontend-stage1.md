# Next.js Frontend Stage 1 — Foundation, Atomic Design & 1-Hour Auth Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir a fundação isolada do novo frontend em `frontend/` (Next.js 15 App Router + TypeScript + Tailwind CSS v4 + tokens de `style.css`), com biblioteca base em Atomic Design testada, sessão de 1 hora em cookie `HttpOnly` via Proxy BFF, guarda de rotas e o Shell navegável das 12 abas com contadores de alerta em tempo real vindos da API NestJS.

**Architecture:** Aplicação Next.js 15 isolada em `frontend/` (deixando o protótipo HTML/CSS/JS da raiz intocado). A comunicação com o backend NestJS (`/api/v1`) passa por Route Handlers BFF (`/api/auth/*` e `/api/backend/[...path]`) que gerenciam o JWT em cookie `HttpOnly` (`maxAge=3600`) sem expor tokens ao JavaScript do navegador. Os componentes seguem estritamente Atomic Design (`atoms` → `molecules` → `organisms` → `templates` → `app` Pages), alimentados no cliente por TanStack Query v5 e tipos sincronizados com o Swagger da API.

**Tech Stack:** Node.js 22 LTS, Next.js 15 (App Router), React 19, TypeScript 5, Tailwind CSS 4, TanStack Query 5, `openapi-typescript` 7, Vitest 3 + React Testing Library + `jsdom`, Playwright.

## Global Constraints

- Nenhum arquivo do protótipo estático na raiz (`index.html`, `style.css`, `app.js`, `js/`, `banco-fabrica.json`) pode ser modificado ou removido nesta etapa.
- Todo código novo de frontend deve residir exclusivamente dentro de `frontend/`.
- A API NestJS + PostgreSQL é a única fonte de dados operacionais; `localStorage` só pode armazenar o tema (`fabrica-gastos-theme`).
- `atoms/` e `molecules/` são 100% apresentacionais: proibido importar `useQuery`, `useMutation` ou `apiClient` dentro deles.
- O token de sessão vive exclusivamente no cookie `factory_session` (`HttpOnly`, `SameSite=lax`, `Path=/`, `Max-Age=3600`); em qualquer resposta `401`, o cookie é limpo e o usuário é redirecionado para `/login?reason=expired` vendo `"Sua sessão expirou. Entre novamente."`.
- Nenhum código de erro em inglês do backend pode vazar cru para o operador; toda falha de API deve passar por `translateApiError()`.

---

## File Structure (Stage 1)

- Create: `frontend/package.json` — Scripts (`dev`, `build`, `start`, `typecheck`, `test`, `test:e2e`, `generate:api-types`) e dependências.
- Create: `frontend/tsconfig.json`, `frontend/next.config.ts`, `frontend/postcss.config.mjs`, `frontend/.gitignore`, `frontend/.env.example` — Configuração Next.js 15 + TypeScript estrito + Tailwind v4.
- Create: `frontend/vitest.config.ts`, `frontend/vitest.setup.ts` — Ambiente `jsdom` + `@testing-library/jest-dom` e alias `@/*`.
- Create: `frontend/src/styles/globals.css` — Variáveis CSS (`:root`, `[data-theme]`, dark mode), Tailwind `@theme`, estilos semânticos responsivos (`.tw-cards`, `nav a`) e `@media print`.
- Create: `frontend/src/types/api.d.ts` & `frontend/src/types/contracts.ts` — Tipos OpenAPI baseline e contratos estritos de resposta/requisição da API v1.
- Create: `frontend/src/lib/constants.ts` — Lista canônica das 12 `TABS`, temas (`THEMES`, `THEME_KEY`) e nome do cookie (`SESSION_COOKIE_NAME`).
- Create: `frontend/src/lib/formatters.ts` & `frontend/src/lib/formatters.spec.ts` — `brl`, `num`, `isoDate`, `today`, `dt`, `dueStatus`.
- Create: `frontend/src/lib/sorting.ts` & `frontend/src/lib/sorting.spec.ts` — `sortRows` com colação `pt-BR` numérica e `SortState`.
- Create: `frontend/src/lib/api-errors.ts` & `frontend/src/lib/api-errors.spec.ts` — `ApiClientError` e `translateApiError` (mapa completo `code → pt-BR`).
- Create: `frontend/src/components/atoms/` — `Button.tsx`, `Input.tsx`, `Select.tsx`, `Textarea.tsx`, `Label.tsx`, `Badge.tsx`, `Icon.tsx`, `StatusDot.tsx`, `BarTrack.tsx` (+ `frontend/src/components/atoms/atoms.spec.tsx`).
- Create: `frontend/src/providers/theme-provider.tsx` & `frontend/src/components/molecules/ThemeToggle.tsx` (+ `ThemeToggle.spec.tsx`) — Ciclo `auto` → `light` → `dark`.
- Create: `frontend/src/components/molecules/` — `FormField.tsx`, `SearchBar.tsx`, `PeriodBar.tsx`, `KpiCard.tsx`, `AlertCard.tsx`, `StatusPill.tsx`, `SortableHeader.tsx`, `MobileSortSelect.tsx`, `EmptyTableState.tsx` (+ testes unitários `PeriodBar.spec.tsx` e `molecules.spec.tsx`).
- Create: `frontend/src/components/organisms/DataTable.tsx`, `DataTable.spec.tsx`, `RankingCard.tsx`, `RankingCard.spec.tsx` — Organismos reutilizáveis de tabela ordenável responsiva e gráfico de barras top-6.
- Create: `frontend/src/lib/backend-proxy.ts`, `frontend/src/app/api/auth/login/route.ts`, `logout/route.ts`, `me/route.ts`, `frontend/src/app/api/backend/[...path]/route.ts`, `frontend/src/middleware.ts`, `frontend/src/lib/api-client.ts`, `frontend/src/providers/query-provider.tsx` (+ `frontend/src/lib/api-client.spec.ts`) — Camada BFF `HttpOnly` de 1h, guarda de rotas e cliente TanStack Query com status de sincronização.
- Create: `frontend/src/features/auth/use-auth.ts`, `frontend/src/features/shell/period-context.tsx`, `frontend/src/features/shell/use-shell-badges.ts` — Hooks de sessão, filtro compartilhado de período e cálculo dos 3 badges do menu.
- Create: `frontend/src/components/organisms/LoginForm.tsx`, `AppHeader.tsx`, `MainNav.tsx` (+ `MainNav.spec.tsx`) e `frontend/src/components/templates/AuthTemplate.tsx`, `AppShellTemplate.tsx`, `StagePlaceholderCard.tsx`.
- Create: `frontend/src/app/layout.tsx`, `frontend/src/app/page.tsx`, `frontend/src/app/login/page.tsx`, `frontend/src/app/(protected)/layout.tsx` e as 12 páginas `frontend/src/app/(protected)/{painel,estoque,entradas,consumo,perdas,producao,vendas,despesas,creditos,contas,cadastros,auditoria}/page.tsx`.
- Create: `frontend/playwright.config.ts` & `frontend/e2e/stage1-auth-and-shell.spec.ts` — Suíte E2E ponta a ponta contra NestJS + `postgres_test`.

---

### Task 1: Scaffold Next.js 15, Tokens CSS, Contratos Base e Utilitários (`formatters`, `sorting`, `api-errors`)

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/next.config.ts`
- Create: `frontend/postcss.config.mjs`
- Create: `frontend/.gitignore`
- Create: `frontend/.env.example`
- Create: `frontend/vitest.config.ts`
- Create: `frontend/vitest.setup.ts`
- Create: `frontend/src/styles/globals.css`
- Create: `frontend/src/types/api.d.ts`
- Create: `frontend/src/types/contracts.ts`
- Create: `frontend/src/lib/constants.ts`
- Create: `frontend/src/lib/formatters.ts`
- Create: `frontend/src/lib/formatters.spec.ts`
- Create: `frontend/src/lib/sorting.ts`
- Create: `frontend/src/lib/sorting.spec.ts`
- Create: `frontend/src/lib/api-errors.ts`
- Create: `frontend/src/lib/api-errors.spec.ts`

**Interfaces:**
- Produces:
  - `TABS: readonly TabDefinition[]`, `THEMES`, `THEME_LABELS`, `THEME_KEY`, `SESSION_COOKIE_NAME` (`@/lib/constants`)
  - `brl(value: number | null | undefined): string`, `num(value: number | null | undefined): string`, `isoDate(date: Date): string`, `today(): string`, `dt(iso?: string | null): string`, `dueStatus(due?: string | null, refToday?: string): DueStatusInfo` (`@/lib/formatters`)
  - `SortDirection = 1 | -1`, `SortState { key: string; dir: SortDirection }`, `sortRows<T>(list: readonly T[], sort: SortState | null, accessors: Record<string, (row: T) => string | number | null | undefined>): T[]` (`@/lib/sorting`)
  - `ApiClientError`, `translateApiError(error: unknown): string` (`@/lib/api-errors`)
  - `AuthUser`, `LoginResponse`, `MeResponse`, `MaterialDto`, `CashflowResponseDto`, `ApiErrorEnvelope` (`@/types/contracts`)

- [ ] **Step 1: Criar os arquivos de configuração do projeto em `frontend/` e instalar dependências**

Criar `frontend/package.json`:
```json
{
  "name": "factory-management-frontend",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev --port 3000",
    "build": "next build",
    "start": "next start --port 3000",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "generate:api-types": "openapi-typescript http://localhost:3001/api/docs-json -o src/types/api.d.ts"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.66.0",
    "next": "^15.2.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@playwright/test": "^1.50.0",
    "@tailwindcss/postcss": "^4.0.0",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.2.0",
    "@testing-library/user-event": "^14.6.1",
    "@types/node": "^22.10.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.3.4",
    "jsdom": "^26.0.0",
    "openapi-typescript": "^7.6.0",
    "postcss": "^8.5.0",
    "tailwindcss": "^4.0.0",
    "typescript": "^5.7.3",
    "vitest": "^3.0.0"
  }
}
```

Criar `frontend/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules", "e2e", "playwright-report", "test-results"]
}
```

Criar `frontend/next.config.ts`:
```typescript
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
```

Criar `frontend/postcss.config.mjs`:
```javascript
const config = {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};

export default config;
```

Criar `frontend/.gitignore`:
```text
node_modules/
.next/
out/
coverage/
playwright-report/
test-results/
.env
.env.local
next-env.d.ts
*.tsbuildinfo
```

Criar `frontend/.env.example`:
```dotenv
BACKEND_API_URL=http://localhost:3001/api/v1
```

Criar `frontend/vitest.config.ts`:
```typescript
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.spec.{ts,tsx}'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

Criar `frontend/vitest.setup.ts`:
```typescript
import '@testing-library/jest-dom/vitest';
```

Instalar as dependências em `frontend/`:
Run: `Set-Location frontend; npm install`
Expected: `added ... packages` com código de saída `0`.

- [ ] **Step 2: Criar `globals.css` (tokens + Tailwind + print) e contratos tipados (`api.d.ts` e `contracts.ts`)**

Criar `frontend/src/styles/globals.css`:
```css
@import "tailwindcss";

:root {
  color-scheme: light dark;
  --bg: #f5f5f2;
  --surface: #ecebe6;
  --card: #ffffff;
  --tx: #181816;
  --mu: #5f5e58;
  --bd: #e2e0d8;
  --bd-strong: #cbc8bc;
  --ac: #146c5e;
  --ac-hover: #0f584c;
  --acx: #ffffff;
  --ac-soft: rgba(20, 108, 94, 0.1);
  --gn: #157347;
  --gn-soft: rgba(21, 115, 71, 0.12);
  --rd: #b42318;
  --rd-soft: rgba(180, 35, 24, 0.11);
  --wn: #9a5b08;
  --wn-soft: rgba(180, 110, 10, 0.12);
  --shadow-sm: 0 1px 2px rgba(16, 24, 40, 0.06), 0 1px 3px rgba(16, 24, 40, 0.04);
  --radius: 12px;
  --radius-sm: 8px;
  accent-color: var(--ac);
}

:root[data-theme="light"] {
  color-scheme: light;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --bg: #121311;
    --surface: #1b1c19;
    --card: #222420;
    --tx: #f0efe9;
    --mu: #a3a29a;
    --bd: #31332e;
    --bd-strong: #454840;
    --ac: #3eb9a3;
    --ac-hover: #52c9b3;
    --acx: #091c18;
    --ac-soft: rgba(62, 185, 163, 0.15);
    --gn: #52d194;
    --gn-soft: rgba(82, 209, 148, 0.15);
    --rd: #f57c73;
    --rd-soft: rgba(245, 124, 115, 0.16);
    --wn: #f0b24a;
    --wn-soft: rgba(240, 178, 74, 0.16);
    --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.35);
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #121311;
  --surface: #1b1c19;
  --card: #222420;
  --tx: #f0efe9;
  --mu: #a3a29a;
  --bd: #31332e;
  --bd-strong: #454840;
  --ac: #3eb9a3;
  --ac-hover: #52c9b3;
  --acx: #091c18;
  --ac-soft: rgba(62, 185, 163, 0.15);
  --gn: #52d194;
  --gn-soft: rgba(82, 209, 148, 0.15);
  --rd: #f57c73;
  --rd-soft: rgba(245, 124, 115, 0.16);
  --wn: #f0b24a;
  --wn-soft: rgba(240, 178, 74, 0.16);
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.35);
}

@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-card: var(--card);
  --color-tx: var(--tx);
  --color-mu: var(--mu);
  --color-bd: var(--bd);
  --color-bd-strong: var(--bd-strong);
  --color-ac: var(--ac);
  --color-ac-hover: var(--ac-hover);
  --color-acx: var(--acx);
  --color-gn: var(--gn);
  --color-rd: var(--rd);
  --color-wn: var(--wn);
}

* { box-sizing: border-box; }
[hidden] { display: none !important; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--tx);
  font: 14.5px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.auth-root { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
.auth-card {
  width: min(100%, 420px);
  padding: 28px;
  border: 1px solid var(--bd);
  border-radius: 16px;
  background: var(--card);
  box-shadow: var(--shadow-sm);
}
.auth-card h1 { margin-bottom: 8px; }
.auth-card p { margin: 0 0 20px; color: var(--mu); }
.auth-card label { display: block; margin: 12px 0 5px; font-weight: 600; }
.auth-card input { width: 100%; min-height: 42px; }
.auth-card button { width: 100%; margin-top: 18px; }
.auth-error { min-height: 20px; margin-top: 12px; color: var(--rd); }
.user-label { color: var(--mu); font-size: 12.5px; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.wrap { max-width: 1080px; margin: 0 auto; padding: 20px 16px 32px; }
.top { display: flex; justify-content: space-between; align-items: center; gap: 14px; flex-wrap: wrap; margin-bottom: 16px; }
.brand { display: flex; align-items: center; gap: 12px; }
.brand-icon { width: 40px; height: 40px; border-radius: 10px; background: var(--ac-soft); color: var(--ac); display: grid; place-items: center; flex: none; }
.brand-icon svg { width: 22px; height: 22px; fill: currentColor; }
h1 { font-size: 19px; font-weight: 700; line-height: 1.25; margin: 0; letter-spacing: -0.01em; }
.brand-sub { margin: 2px 0 0; font-size: 12.5px; color: var(--mu); }
h2 { font-size: 15.5px; font-weight: 650; margin: 0 0 12px; letter-spacing: -0.01em; }
small { color: var(--mu); font-size: 12px; }
h2.sec { margin: 22px 0 10px; }
.hint { margin: -4px 0 14px; color: var(--mu); font-size: 12.5px; }
.top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.status-pill { display: inline-flex; align-items: center; gap: 7px; height: 38px; padding: 0 11px; border-radius: 999px; background: var(--card); border: 1px solid var(--bd); }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--gn); box-shadow: 0 0 0 3px var(--gn-soft); flex: none; }
.status-pill small { color: var(--mu); font-weight: 500; white-space: nowrap; }
.status-pill[data-state="error"] { border-color: var(--rd); }
.status-pill[data-state="error"] .status-dot { background: var(--rd); box-shadow: 0 0 0 3px var(--rd-soft); }
.status-pill[data-state="pending"] .status-dot { background: var(--wn); box-shadow: 0 0 0 3px var(--wn-soft); }

.ico { width: 16px; height: 16px; fill: currentColor; flex: none; display: inline-block; }

.nav-wrap { margin-bottom: 18px; }
.nav-toggle {
  display: none; width: 100%; min-height: 44px; padding: 10px 14px; background: var(--card);
  border: 1px solid var(--bd); border-radius: 11px; color: var(--tx); font: inherit; font-size: 14px;
  justify-content: space-between; align-items: center; cursor: pointer; box-shadow: var(--shadow-sm);
}
.nav-toggle-lbl { display: inline-flex; align-items: center; gap: 8px; }
.nav-toggle-cap { color: var(--mu); font-weight: 500; }
.nav-toggle-ico { font-size: 16px; line-height: 1; color: var(--mu); }

nav {
  display: flex; flex-wrap: wrap; gap: 4px; overflow: visible; padding: 4px;
  background: var(--surface); border: 1px solid var(--bd); border-radius: 11px; scrollbar-width: thin;
}
nav a, nav button {
  flex: none; display: inline-flex; align-items: center; gap: 6px; text-decoration: none;
  border: 0; background: transparent; color: var(--mu); min-height: 40px; padding: 7px 11px;
  border-radius: 8px; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
  white-space: nowrap; transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
nav a:hover:not(.on), nav button:hover:not(.on) { color: var(--tx); background: var(--card); }
nav a.on, nav button.on { background: var(--card); color: var(--ac); font-weight: 600; box-shadow: var(--shadow-sm); }

.tab-badge {
  display: inline-flex; align-items: center; justify-content: center; min-width: 19px; height: 19px;
  padding: 0 6px; border-radius: 999px; font-size: 11px; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums;
}
.tab-badge.warn { background: var(--wn-soft); color: var(--wn); }
.tab-badge.neg { background: var(--rd-soft); color: var(--rd); }

.card, .kpi { background: var(--card); border: 1px solid var(--bd); border-radius: var(--radius); padding: 16px; box-shadow: var(--shadow-sm); }
.card { margin-bottom: 14px; }
.danger-zone { border-color: var(--rd); border-style: dashed; }
.danger-zone h2 { color: var(--rd); }

.grid { display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); margin-bottom: 12px; }
.grid .span2 { grid-column: span 2; }
.grid .wide { grid-column: 1 / -1; }
.cols { display: grid; gap: 14px; grid-template-columns: repeat(2, minmax(0, 1fr)); margin-bottom: 14px; }
.cols .card { margin-bottom: 0; }

.kpi-grid { display: grid; gap: 12px; grid-template-columns: repeat(4, minmax(0, 1fr)); margin-bottom: 14px; }
.cash-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.kpi { display: flex; flex-direction: column; justify-content: flex-start; gap: 4px; }
.kpi small { display: block; font-size: 12.5px; color: var(--mu); }
.kpi b { font-size: 20px; font-weight: 700; letter-spacing: -0.02em; font-variant-numeric: tabular-nums; }
.kpi .sub { display: block; margin-top: 2px; font-size: 12px; color: var(--mu); }
.kpi.kpi-main { grid-column: span 2; background: linear-gradient(135deg, var(--card) 75%, var(--rd-soft)); border-color: var(--bd-strong); }
.kpi.kpi-main b { font-size: 25px; }

.alert-card { background: var(--wn-soft); border: 1px solid var(--wn); border-radius: var(--radius); padding: 14px 16px; margin-bottom: 14px; }
.alert-card.alert-danger { background: var(--rd-soft); border-color: var(--rd); }
.alert-danger .alert-head { color: var(--rd); }
.alert-head { display: flex; align-items: center; gap: 8px; color: var(--wn); font-weight: 650; font-size: 14px; margin-bottom: 10px; }
.alert-tags { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.alert-tag { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--card); border: 1px solid var(--bd); font-size: 12.5px; color: var(--tx); font-variant-numeric: tabular-nums; }
.alert-tag strong { color: var(--wn); }
.alert-danger .alert-tag strong { color: var(--rd); }

label { display: block; font-size: 12.5px; font-weight: 500; color: var(--mu); margin-bottom: 5px; }
input, select, textarea {
  width: 100%; min-height: 38px; padding: 6px 10px; border: 1px solid var(--bd); border-radius: var(--radius-sm);
  background: var(--bg); color: var(--tx); font: inherit; transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
input:hover, select:hover, textarea:hover { border-color: var(--bd-strong); }
input:disabled, select:disabled, textarea:disabled { opacity: 0.55; cursor: not-allowed; background: var(--surface); }

button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; font: inherit; cursor: pointer; transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease; }
button:disabled { opacity: 0.6; cursor: not-allowed; }
button.p { min-height: 38px; padding: 6px 16px; background: var(--ac); color: var(--acx); border: 1px solid var(--ac); border-radius: var(--radius-sm); font-weight: 600; }
button.p:hover:not(:disabled) { background: var(--ac-hover); border-color: var(--ac-hover); }
button.s { min-height: 38px; padding: 6px 13px; background: var(--card); border: 1px solid var(--bd); color: var(--tx); border-radius: var(--radius-sm); font-weight: 500; }
button.s:hover:not(:disabled) { background: var(--surface); border-color: var(--bd-strong); }
button.x { background: transparent; border: 1px solid transparent; color: var(--rd); padding: 4px 8px; border-radius: 6px; font-size: 13px; font-weight: 500; }
button.x:hover:not(:disabled) { background: var(--rd-soft); }
button.e { background: transparent; border: 1px solid transparent; color: var(--ac); padding: 4px 8px; border-radius: 6px; font-size: 13px; font-weight: 500; }
button.e:hover:not(:disabled) { background: var(--ac-soft); }
button.btn-sm { min-height: 30px; padding: 3px 10px; font-size: 12.5px; }

.form-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.card.fc.editing { border-color: var(--ac); }
.bar-end { margin-left: auto; }
:focus-visible { outline: 3px solid var(--ac); outline-offset: 2px; }

.bar { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
.bar input, .bar select { width: auto; }
.search-box { position: relative; display: inline-flex; align-items: center; flex: 1 1 260px; max-width: 380px; }
.search-box .ico { position: absolute; left: 11px; color: var(--mu); pointer-events: none; }
.search-box input { width: 100%; padding-left: 34px; background: var(--card); }

.prev { margin: 12px 0; padding: 10px 12px; border-radius: var(--radius-sm); background: var(--surface); color: var(--mu); font-size: 13.5px; font-variant-numeric: tabular-nums; }
.prev b { color: var(--tx); }
.prev .neg, .neg { color: var(--rd); }
.prev .pos, .pos { color: var(--gn); }
.warn { color: var(--wn); }

.tw { overflow-x: auto; padding: 0; }
table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
thead th { background: var(--surface); color: var(--mu); font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; padding: 11px 12px; border-bottom: 1px solid var(--bd); text-align: left; white-space: nowrap; }
tbody td { padding: 10px 12px; border-bottom: 1px solid var(--bd); white-space: nowrap; vertical-align: middle; }
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover td { background: var(--surface); }
td.r, th.r { text-align: right; font-variant-numeric: tabular-nums; }
td.cut { max-width: 220px; overflow: hidden; text-overflow: ellipsis; color: var(--mu); }
td.act, th.act { text-align: right; width: 1%; }
tfoot td { padding: 10px 12px; background: var(--surface); border-top: 1px solid var(--bd-strong); font-weight: 650; white-space: nowrap; }

th.sortable { padding: 0; }
.sort-btn { width: 100%; padding: 11px 12px; border: 0; background: transparent; color: inherit; font: inherit; text-transform: inherit; letter-spacing: inherit; justify-content: flex-start; gap: 4px; }
.sort-btn:hover { color: var(--tx); }
th.sortable.r .sort-btn { justify-content: flex-end; }
th.sortable.sorted .sort-btn { color: var(--ac); }
.sort-ind { font-size: 12px; line-height: 1; opacity: 0.45; }
th.sortable.sorted .sort-ind { opacity: 1; }

.badge { display: inline-flex; align-items: center; padding: 2px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; line-height: 1.5; }
.badge.pos { background: var(--gn-soft); color: var(--gn); }
.badge.neg { background: var(--rd-soft); color: var(--rd); }
.badge.warn { background: var(--wn-soft); color: var(--wn); }
.badge.muted { background: var(--surface); color: var(--mu); }

.msg { color: var(--rd); font-size: 13px; margin-top: 8px; }
.msg:empty { display: none; }
.empty { color: var(--mu); padding: 18px 12px; text-align: center; }

.br { display: grid; grid-template-columns: minmax(100px, 160px) 1fr 96px; gap: 10px; align-items: center; margin: 8px 0; font-size: 13px; }
.br span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--tx); }
.br-track { display: block; width: 100%; height: 10px; border-radius: 999px; background: var(--surface); overflow: hidden; }
.br-track i { display: block; height: 100%; border-radius: 999px; background: var(--ac); min-width: 3px; }
.br b { font-variant-numeric: tabular-nums; font-weight: 600; text-align: right; }

.mobile-sort { display: none; align-items: center; gap: 10px; margin-bottom: 12px; }
.mobile-sort label { margin: 0; white-space: nowrap; font-size: 14px; color: var(--mu); }

@media (max-width: 860px) {
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kpi.kpi-main { grid-column: span 2; }
}

@media (max-width: 768px) {
  input, select, textarea { font-size: 16px; }
  .nav-toggle { display: flex; }
  .nav-wrap nav { display: none; margin-top: 8px; }
  .nav-wrap.open nav { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; padding: 8px; overflow: visible; }
  .nav-wrap.open nav a, .nav-wrap.open nav button { min-height: 44px; display: flex; align-items: center; justify-content: space-between; gap: 6px; text-align: left; white-space: normal; padding: 8px 10px; font-size: 13.5px; }
  .mobile-sort { display: flex; }
  .mobile-sort select { flex: 1; min-height: 44px; }
  .tw-cards { background: transparent; border: 0; box-shadow: none; overflow: visible; }
  .tw-cards table, .tw-cards tbody, .tw-cards tfoot, .tw-cards tr, .tw-cards td { display: block; width: 100%; }
  .tw-cards thead { display: none; }
  .tw-cards tbody tr, .tw-cards tfoot tr { display: flex; flex-direction: column; background: var(--card); border: 1px solid var(--bd); border-radius: var(--radius); box-shadow: var(--shadow-sm); padding: 12px 14px; margin-bottom: 12px; }
  .tw-cards tfoot tr { background: var(--surface); border-color: var(--bd-strong); margin-bottom: 0; }
  .tw-cards tbody td, .tw-cards tfoot td { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 7px 0; border: 0; border-bottom: 1px solid var(--bd); background: transparent; font-size: 14px; white-space: normal; text-align: right; }
  .tw-cards tbody td[data-label]::before, .tw-cards tfoot td[data-label]::before { content: attr(data-label); color: var(--mu); font-size: 13px; font-weight: 500; text-align: left; flex: none; }
  .tw-cards tbody td.card-title { order: -1; display: block; text-align: left; font-size: 15px; font-weight: 700; color: var(--tx); padding: 2px 0 10px; border-bottom: 1px solid var(--bd); }
  .tw-cards tbody td.card-title::before { display: none; }
  .tw-cards tbody td.act { justify-content: flex-end; gap: 8px; padding: 12px 0 2px; border-bottom: 0; width: 100%; }
  .tw-cards tbody td.empty { display: block; text-align: center; border-bottom: 0; padding: 18px 8px; }
  .tw-cards tfoot td.tfoot-title { display: block; text-align: left; font-size: 14px; font-weight: 700; padding: 2px 0 8px; }
  .tw-cards tfoot td.tfoot-spacer { display: none; }
}

@media (max-width: 640px) {
  .cols { grid-template-columns: 1fr; }
}

@media print {
  :root, :root[data-theme="dark"] {
    color-scheme: light;
    --bg: #ffffff;
    --surface: #f4f4f2;
    --card: #ffffff;
    --tx: #111111;
    --mu: #555555;
    --bd: #d4d4d0;
    --bd-strong: #b8b8b2;
    --ac: #146c5e;
    --gn: #157347;
    --gn-soft: rgba(21, 115, 71, 0.12);
    --rd: #b42318;
    --rd-soft: rgba(180, 35, 24, 0.11);
    --wn: #9a5b08;
    --wn-soft: rgba(180, 110, 10, 0.12);
    --shadow-sm: none;
  }
  body { background: #ffffff; color: #111111; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .wrap { max-width: none; padding: 0; }
  nav, .nav-wrap, button, .fc, .bar, .top-actions, .search-box { display: none !important; }
  .card, .kpi, .alert-card { break-inside: avoid; box-shadow: none; }
}
```

Criar `frontend/src/types/api.d.ts` (baseline OpenAPI sincronizável via `npm run generate:api-types`):
```typescript
export interface paths {
  '/api/v1/health': { get: Record<string, unknown> };
  '/api/v1/auth/login': { post: Record<string, unknown> };
  '/api/v1/auth/me': { get: Record<string, unknown> };
  '/api/v1/auth/logout': { post: Record<string, unknown> };
  '/api/v1/materials': { get: Record<string, unknown>; post: Record<string, unknown> };
  '/api/v1/payables': { get: Record<string, unknown> };
  '/api/v1/payables/cashflow': { get: Record<string, unknown> };
}
```

Criar `frontend/src/types/contracts.ts`:
```typescript
export interface ApiErrorEnvelope {
  statusCode: number;
  code?: string;
  message: string | string[];
  timestamp?: string;
  path?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  expiresAt: string;
  user: AuthUser;
}

export interface SessionInfoResponse {
  user: AuthUser;
  expiresAt: string;
}

export interface MaterialDto {
  id: string;
  name: string;
  category: string | null;
  unit: string;
  minStock: number;
  supplier: string | null;
  boughtQuantity: number;
  boughtCost: number;
  usedQuantity: number;
  lostQuantity: number;
  stock: number;
  averageCost: number;
  stockValue: number;
  isLowStock: boolean;
}

export type BackendDueStatus = 'OVERDUE' | 'DUE_TODAY' | 'ON_TIME' | 'NO_DUE_DATE';

export interface CashflowItemDto {
  flow: 'PAYABLE' | 'RECEIVABLE';
  sourceType: 'MATERIAL_ENTRY' | 'EXPENSE' | 'SALE';
  sourceId: string;
  date: string | null;
  dueDate: string | null;
  dueStatus: BackendDueStatus;
  description: string;
  amount: number;
}

export interface CashflowResponseDto {
  period: { from: string | null; to: string | null };
  items: CashflowItemDto[];
  totalPayable: number;
  totalReceivable: number;
  projectedNet: number;
}
```

- [ ] **Step 3: Escrever os testes unitários que falham para `formatters`, `sorting` e `api-errors`**

Criar `frontend/src/lib/formatters.spec.ts`:
```typescript
import { describe, expect, it } from 'vitest';
import { brl, dt, dueStatus, isoDate, num } from './formatters';

describe('formatters', () => {
  it('formats BRL currency and pt-BR numbers with 2 max fraction digits', () => {
    expect(brl(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50');
    expect(brl(null).replace(/\s/g, ' ')).toBe('R$ 0,00');
    expect(num(1250.567)).toBe('1.250,57');
    expect(num(80)).toBe('80');
  });

  it('converts Date and ISO date strings accurately', () => {
    expect(isoDate(new Date(2026, 11, 3))).toBe('2026-12-03');
    expect(dt('2026-12-03')).toBe('03/12/2026');
    expect(dt('')).toBe('—');
    expect(dt(null)).toBe('—');
  });

  it('computes dueStatus identical to legacy prototype', () => {
    expect(dueStatus('', '2026-12-03')).toEqual({ label: 'Sem data', cls: 'muted', rank: 3 });
    expect(dueStatus('2026-12-02', '2026-12-03')).toEqual({ label: 'Vencida', cls: 'neg', rank: 0 });
    expect(dueStatus('2026-12-03', '2026-12-03')).toEqual({ label: 'Vence hoje', cls: 'warn', rank: 1 });
    expect(dueStatus('2026-12-05', '2026-12-03')).toEqual({ label: 'Em dia', cls: 'pos', rank: 2 });
  });
});
```

Criar `frontend/src/lib/sorting.spec.ts`:
```typescript
import { describe, expect, it } from 'vitest';
import { sortRows } from './sorting';

describe('sortRows', () => {
  const sample = [
    { name: 'Linha 10', qty: 50 },
    { name: 'Linha 2', qty: 120 },
    { name: 'Linha 1', qty: 30 },
  ];

  it('sorts numbers ascending and descending without mutating original array', () => {
    const asc = sortRows(sample, { key: 'qty', dir: 1 }, { qty: (r) => r.qty });
    expect(asc.map((r) => r.qty)).toEqual([30, 50, 120]);
    const desc = sortRows(sample, { key: 'qty', dir: -1 }, { qty: (r) => r.qty });
    expect(desc.map((r) => r.qty)).toEqual([120, 50, 30]);
    expect(sample[0].name).toBe('Linha 10');
  });

  it('sorts strings using pt-BR natural numeric collation', () => {
    const sorted = sortRows(sample, { key: 'name', dir: 1 }, { name: (r) => r.name });
    expect(sorted.map((r) => r.name)).toEqual(['Linha 1', 'Linha 2', 'Linha 10']);
  });
});
```

Criar `frontend/src/lib/api-errors.spec.ts`:
```typescript
import { describe, expect, it } from 'vitest';
import { ApiClientError, translateApiError } from './api-errors';

describe('translateApiError', () => {
  it('translates known backend domain error codes to pt-BR', () => {
    expect(translateApiError(new ApiClientError(401, 'Credenciales', 'INVALID_CREDENTIALS'))).toBe(
      'E-mail ou senha inválidos, ou usuário inativo.',
    );
    expect(translateApiError(new ApiClientError(422, 'Low stock', 'INSUFFICIENT_MATERIAL_STOCK'))).toBe(
      'Saldo em estoque insuficiente para realizar esta baixa.',
    );
    expect(translateApiError(new ApiClientError(409, 'Has movements', 'MATERIAL_HAS_MOVEMENTS'))).toBe(
      'Não é possível excluir este material pois já existem movimentações vinculadas.',
    );
  });

  it('handles HTTP 400 validation errors, 429 rate limits, and network fallbacks', () => {
    expect(translateApiError(new ApiClientError(400, 'quantity must be positive'))).toBe(
      'Dados inválidos no formulário. Verifique os campos preenchidos e tente novamente.',
    );
    expect(translateApiError(new ApiClientError(429, 'Too many requests'))).toBe(
      'Muitas tentativas de acesso. Aguarde um instante e tente novamente.',
    );
    expect(translateApiError(new Error('Failed to fetch'))).toBe(
      'Não foi possível comunicar com o servidor. Verifique sua conexão e tente novamente.',
    );
  });
});
```

- [ ] **Step 4: Rodar o Vitest e verificar a falha inicial**

Run: `Set-Location frontend; npm test`
Expected: FAIL com erro de resolução (`Cannot find module './formatters'`, `'./sorting'`, `'./api-errors'`).

- [ ] **Step 5: Implementar `constants.ts`, `formatters.ts`, `sorting.ts` e `api-errors.ts`**

Criar `frontend/src/lib/constants.ts`:
```typescript
export type TabKey =
  | 'painel'
  | 'estoque'
  | 'entradas'
  | 'consumo'
  | 'perdas'
  | 'producao'
  | 'vendas'
  | 'despesas'
  | 'creditos'
  | 'contas'
  | 'cadastros'
  | 'auditoria';

export interface TabDefinition {
  key: TabKey;
  label: string;
  href: `/${TabKey}`;
  stage: 2 | 3 | 4;
}

export const TABS: readonly TabDefinition[] = [
  { key: 'painel', label: 'Painel', href: '/painel', stage: 4 },
  { key: 'estoque', label: 'Estoque materiais', href: '/estoque', stage: 2 },
  { key: 'entradas', label: 'Compras / Entradas', href: '/entradas', stage: 2 },
  { key: 'consumo', label: 'Consumo', href: '/consumo', stage: 2 },
  { key: 'perdas', label: 'Aparas e perdas', href: '/perdas', stage: 2 },
  { key: 'producao', label: 'Produção', href: '/producao', stage: 3 },
  { key: 'vendas', label: 'Vendas', href: '/vendas', stage: 3 },
  { key: 'despesas', label: 'Gastos gerais', href: '/despesas', stage: 4 },
  { key: 'creditos', label: 'Crédito de sócio', href: '/creditos', stage: 4 },
  { key: 'contas', label: 'Caixa e contas', href: '/contas', stage: 4 },
  { key: 'cadastros', label: 'Planilha e backup', href: '/cadastros', stage: 4 },
  { key: 'auditoria', label: 'Histórico', href: '/auditoria', stage: 4 },
] as const;

export const THEME_KEY = 'fabrica-gastos-theme';
export const LEGACY_STORAGE_KEY = 'fabrica-gastos-v1';
export const SESSION_COOKIE_NAME = 'factory_session';
export const SESSION_MAX_AGE_SECONDS = 3600;

export const THEMES = ['auto', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEMES)[number];

export const THEME_LABELS: Record<ThemeMode, string> = {
  auto: 'Tema: Auto',
  light: 'Tema: Claro',
  dark: 'Tema: Escuro',
};
```

Criar `frontend/src/lib/formatters.ts`:
```typescript
export type BadgeTone = 'pos' | 'neg' | 'warn' | 'muted';

export interface DueStatusInfo {
  label: string;
  cls: BadgeTone;
  rank: number;
}

export function brl(value: number | null | undefined): string {
  return (Number(value) || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function num(value: number | null | undefined): string {
  return (Number(value) || 0).toLocaleString('pt-BR', {
    maximumFractionDigits: 2,
  });
}

export function isoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function today(): string {
  return isoDate(new Date());
}

export function dt(iso?: string | null): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const parts = clean.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : clean;
}

export function dueStatus(due?: string | null, refToday: string = today()): DueStatusInfo {
  if (!due) return { label: 'Sem data', cls: 'muted', rank: 3 };
  const cleanDue = due.slice(0, 10);
  if (cleanDue < refToday) return { label: 'Vencida', cls: 'neg', rank: 0 };
  if (cleanDue === refToday) return { label: 'Vence hoje', cls: 'warn', rank: 1 };
  return { label: 'Em dia', cls: 'pos', rank: 2 };
}
```

Criar `frontend/src/lib/sorting.ts`:
```typescript
export type SortDirection = 1 | -1;

export interface SortState {
  key: string;
  dir: SortDirection;
}

export function toggleSortState(current: SortState | null, key: string): SortState {
  if (current && current.key === key) {
    return { key, dir: (current.dir * -1) as SortDirection };
  }
  return { key, dir: 1 };
}

export function parseSortSpec(spec: string): SortState | null {
  if (!spec) return null;
  const [key, rawDir] = spec.split(':');
  if (!key) return null;
  return { key, dir: Number(rawDir) === -1 ? -1 : 1 };
}

export function sortRows<T>(
  list: readonly T[],
  sort: SortState | null,
  accessors: Record<string, (row: T) => string | number | null | undefined>,
): T[] {
  if (!sort || !accessors[sort.key]) return [...list];
  const get = accessors[sort.key];
  const dir = sort.dir;

  return [...list].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    return (
      String(va ?? '').localeCompare(String(vb ?? ''), 'pt-BR', {
        numeric: true,
        sensitivity: 'base',
      }) * dir
    );
  });
}
```

Criar `frontend/src/lib/api-errors.ts`:
```typescript
export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

const ERROR_CODE_MAP: Record<string, string> = {
  INVALID_CREDENTIALS: 'E-mail ou senha inválidos, ou usuário inativo.',
  SESSION_EXPIRED: 'Sua sessão expirou. Entre novamente.',
  UNAUTHORIZED: 'Sua sessão expirou. Entre novamente.',
  EMAIL_ALREADY_IN_USE: 'Este endereço de e-mail já está em uso.',
  MATERIAL_HAS_MOVEMENTS: 'Não é possível excluir este material pois já existem movimentações vinculadas.',
  PRODUCT_ALREADY_EXISTS: 'Já existe um produto cadastrado com este nome.',
  INSUFFICIENT_MATERIAL_STOCK: 'Saldo em estoque insuficiente para realizar esta baixa.',
  NEGATIVE_STOCK_NOT_ALLOWED: 'Operação bloqueada: deixaria o saldo do material negativo.',
  DISCOUNT_EXCEEDS_GROSS_TOTAL: 'O desconto não pode ser maior que o valor bruto da venda.',
  INVALID_BACKUP_PAYLOAD: 'O arquivo selecionado não é um backup JSON válido.',
  INVALID_BACKUP_REFERENCE: 'O backup contém registros apontando para um material inexistente.',
  INVALID_CONFIRMATION: 'Confirmação de segurança inválida para apagar os dados.',
};

export function translateApiError(error: unknown): string {
  if (error instanceof ApiClientError) {
    if (error.code && ERROR_CODE_MAP[error.code]) {
      return ERROR_CODE_MAP[error.code];
    }
    if (error.status === 401) {
      return ERROR_CODE_MAP.SESSION_EXPIRED;
    }
    if (error.status === 429) {
      return 'Muitas tentativas de acesso. Aguarde um instante e tente novamente.';
    }
    if (error.status === 400) {
      return 'Dados inválidos no formulário. Verifique os campos preenchidos e tente novamente.';
    }
  }
  return 'Não foi possível comunicar com o servidor. Verifique sua conexão e tente novamente.';
}
```

- [ ] **Step 6: Rodar os testes e o typecheck para confirmar sucesso**

Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }`
Expected: PASS nas 3 suítes (`formatters.spec.ts`, `sorting.spec.ts`, `api-errors.spec.ts`) e `0` erros no `tsc`.

- [ ] **Step 7: Commit**

```powershell
git add frontend
git commit -m "feat(frontend): scaffold Next.js 15 app, CSS tokens, contracts, and core utilities"
```

---

### Task 2: Atomic Design — `Atoms` e Ciclo de Tema (`ThemeProvider` + `ThemeToggle`)

**Files:**
- Create: `frontend/src/components/atoms/Button.tsx`
- Create: `frontend/src/components/atoms/Input.tsx`
- Create: `frontend/src/components/atoms/Select.tsx`
- Create: `frontend/src/components/atoms/Textarea.tsx`
- Create: `frontend/src/components/atoms/Label.tsx`
- Create: `frontend/src/components/atoms/Badge.tsx`
- Create: `frontend/src/components/atoms/Icon.tsx`
- Create: `frontend/src/components/atoms/StatusDot.tsx`
- Create: `frontend/src/components/atoms/BarTrack.tsx`
- Create: `frontend/src/components/atoms/atoms.spec.tsx`
- Create: `frontend/src/providers/theme-provider.tsx`
- Create: `frontend/src/components/molecules/ThemeToggle.tsx`
- Create: `frontend/src/components/molecules/ThemeToggle.spec.tsx`

**Interfaces:**
- Consumes: `THEME_KEY`, `THEMES`, `THEME_LABELS`, `ThemeMode` (`@/lib/constants`), `BadgeTone` (`@/lib/formatters`)
- Produces:
  - `Button`, `Input`, `Select`, `Textarea`, `Label`, `Badge`, `TabBadge`, `Icon`, `StatusDot`, `BarTrack`
  - `ThemeProvider`, `useTheme()`, `ThemeToggle`

- [ ] **Step 1: Escrever os testes que falham para os Atoms e para o `ThemeToggle`**

Criar `frontend/src/components/atoms/atoms.spec.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge, TabBadge } from './Badge';
import { BarTrack } from './BarTrack';
import { Button } from './Button';
import { Icon } from './Icon';
import { Input } from './Input';
import { Label } from './Label';

describe('Atoms', () => {
  it('renders Button variants mapped to legacy CSS classes', () => {
    render(
      <>
        <Button variant="primary">Salvar</Button>
        <Button variant="secondary" size="sm">Cancelar</Button>
        <Button variant="danger">Excluir</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Salvar' })).toHaveClass('p');
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveClass('s', 'btn-sm');
    expect(screen.getByRole('button', { name: 'Excluir' })).toHaveClass('x');
  });

  it('renders Badge, TabBadge, Label, Input, Icon, and BarTrack accurately', () => {
    render(
      <div>
        <Label htmlFor="qty">Quantidade</Label>
        <Input id="qty" defaultValue="10" />
        <Badge tone="pos">Pago</Badge>
        <TabBadge count={3} tone="warn" title="3 abaixo do mínimo" />
        <TabBadge count={0} tone="neg" />
        <Icon name="alert" />
        <BarTrack ratio={0.5} />
      </div>,
    );
    expect(screen.getByLabelText('Quantidade')).toHaveValue('10');
    expect(screen.getByText('Pago')).toHaveClass('badge', 'pos');
    expect(screen.getByTitle('3 abaixo do mínimo')).toHaveTextContent('3');
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });
});
```

Criar `frontend/src/components/molecules/ThemeToggle.spec.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_KEY } from '@/lib/constants';
import { ThemeProvider, useTheme } from '@/providers/theme-provider';
import { ThemeToggle } from './ThemeToggle';

function ThemeConsumerHarness() {
  const { theme, cycleTheme } = useTheme();
  return <ThemeToggle theme={theme} onCycle={cycleTheme} />;
}

describe('ThemeProvider + ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('cycles auto -> light -> dark -> auto and updates html[data-theme] + localStorage', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeConsumerHarness />
      </ThemeProvider>,
    );

    const btn = screen.getByRole('button', { name: 'Tema: Auto' });
    expect(document.documentElement.dataset.theme).toBeUndefined();

    await user.click(btn);
    expect(btn).toHaveTextContent('Tema: Claro');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');

    await user.click(btn);
    expect(btn).toHaveTextContent('Tema: Escuro');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');

    await user.click(btn);
    expect(btn).toHaveTextContent('Tema: Auto');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem(THEME_KEY)).toBe('auto');
  });
});
```

- [ ] **Step 2: Rodar o Vitest para verificar falha**

Run: `Set-Location frontend; npm test`
Expected: FAIL (`Cannot find module './Badge'`, `'@/providers/theme-provider'`).

- [ ] **Step 3: Implementar todos os `Atoms`, `ThemeProvider` e `ThemeToggle`**

Criar `frontend/src/components/atoms/Button.tsx`:
```tsx
import type { ButtonHTMLAttributes } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'edit';
export type ButtonSize = 'md' | 'sm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'p',
  secondary: 's',
  danger: 'x',
  edit: 'e',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const classes = [VARIANT_CLASS[variant], size === 'sm' ? 'btn-sm' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
```

Criar `frontend/src/components/atoms/Input.tsx`:
```tsx
import { forwardRef, type InputHTMLAttributes } from 'react';

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = '', ...rest },
  ref,
) {
  return <input ref={ref} className={className || undefined} {...rest} />;
});
```

Criar `frontend/src/components/atoms/Select.tsx`:
```tsx
import { forwardRef, type SelectHTMLAttributes } from 'react';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className = '', children, ...rest },
  ref,
) {
  return (
    <select ref={ref} className={className || undefined} {...rest}>
      {children}
    </select>
  );
});
```

Criar `frontend/src/components/atoms/Textarea.tsx`:
```tsx
import { forwardRef, type TextareaHTMLAttributes } from 'react';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className = '', ...rest },
  ref,
) {
  return <textarea ref={ref} className={className || undefined} {...rest} />;
});
```

Criar `frontend/src/components/atoms/Label.tsx`:
```tsx
import type { LabelHTMLAttributes } from 'react';

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

export function Label({ children, ...rest }: LabelProps) {
  return <label {...rest}>{children}</label>;
}
```

Criar `frontend/src/components/atoms/Badge.tsx`:
```tsx
import type { ReactNode } from 'react';
import type { BadgeTone } from '@/lib/formatters';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone, children, className = '' }: BadgeProps) {
  const classes = ['badge', tone ?? '', className].filter(Boolean).join(' ');
  return <span className={classes}>{children}</span>;
}

export interface TabBadgeProps {
  count: number;
  tone: 'warn' | 'neg';
  title?: string;
}

export function TabBadge({ count, tone, title }: TabBadgeProps) {
  if (count <= 0) return null;
  return (
    <span className={`tab-badge ${tone}`} title={title}>
      {count}
    </span>
  );
}
```

Criar `frontend/src/components/atoms/Icon.tsx`:
```tsx
export type IconName = 'brand' | 'search' | 'alert' | 'print' | 'csv';

const ICON_PATHS: Record<IconName, string> = {
  brand: 'M4,18V20H8V18H4M4,14V16H14V14H4M10,18V20H14V18H10M16,14V16H20V14H16M16,18V20H20V18H16M2,22V8L7,12V8L12,12V8L17,12L18,2H21L22,12V22H2Z',
  search: 'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z',
  alert: 'M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16',
  print: 'M18,3H6V7H18M19,12A1,1 0 0,1 18,11A1,1 0 0,1 19,10A1,1 0 0,1 20,11A1,1 0 0,1 19,12M16,19H8V14H16M19,8H5A3,3 0 0,0 2,11V17H6V21H18V17H22V11A3,3 0 0,0 19,8Z',
  csv: 'M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20M10,19L12,15H9V10H15V15L13,19H10Z',
};

export function Icon({ name, className = 'ico' }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
```

Criar `frontend/src/components/atoms/StatusDot.tsx`:
```tsx
export function StatusDot() {
  return <span className="status-dot" aria-hidden="true" />;
}
```

Criar `frontend/src/components/atoms/BarTrack.tsx`:
```tsx
export function BarTrack({ ratio }: { ratio: number }) {
  const pct = Math.max(0, Math.min(100, ratio * 100));
  return (
    <span className="br-track">
      <i style={{ width: `${pct}%` }} />
    </span>
  );
}
```

Criar `frontend/src/providers/theme-provider.tsx`:
```tsx
'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { THEME_KEY, THEMES, type ThemeMode } from '@/lib/constants';

interface ThemeContextValue {
  theme: ThemeMode;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'auto',
  cycleTheme: () => undefined,
});

function applyDomTheme(mode: ThemeMode) {
  if (typeof document === 'undefined') return;
  if (mode === 'auto') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = mode;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('auto');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      if (saved && THEMES.includes(saved)) {
        setTheme(saved);
        applyDomTheme(saved);
      } else {
        applyDomTheme('auto');
      }
    } catch {
      applyDomTheme('auto');
    }
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = THEMES[(THEMES.indexOf(prev) + 1) % THEMES.length];
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Ignore storage write blocks
      }
      applyDomTheme(next);
      return next;
    });
  }, []);

  return <ThemeContext.Provider value={{ theme, cycleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
```

Criar `frontend/src/components/molecules/ThemeToggle.tsx`:
```tsx
import { Button } from '@/components/atoms/Button';
import { THEME_LABELS, type ThemeMode } from '@/lib/constants';

export interface ThemeToggleProps {
  theme: ThemeMode;
  onCycle: () => void;
}

export function ThemeToggle({ theme, onCycle }: ThemeToggleProps) {
  return (
    <Button variant="secondary" onClick={onCycle} title="Alternar tema">
      {THEME_LABELS[theme]}
    </Button>
  );
}
```

- [ ] **Step 4: Rodar os testes e o typecheck**

Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }`
Expected: PASS em todas as suítes e `0` erros no TypeScript.

- [ ] **Step 5: Commit**

```powershell
git add frontend/src/components/atoms frontend/src/providers/theme-provider.tsx frontend/src/components/molecules/ThemeToggle.tsx frontend/src/components/molecules/ThemeToggle.spec.tsx
git commit -m "feat(frontend): add Atomic Design atoms and theme cycle provider"
```

---

### Task 3: Atomic Design — `Molecules` (`FormField`, `SearchBar`, `PeriodBar`, `KpiCard`, `AlertCard`, `StatusPill`, Table Molecules)

**Files:**
- Create: `frontend/src/components/molecules/FormField.tsx`
- Create: `frontend/src/components/molecules/SearchBar.tsx`
- Create: `frontend/src/components/molecules/PeriodBar.tsx`
- Create: `frontend/src/components/molecules/KpiCard.tsx`
- Create: `frontend/src/components/molecules/AlertCard.tsx`
- Create: `frontend/src/components/molecules/StatusPill.tsx`
- Create: `frontend/src/components/molecules/SortableHeader.tsx`
- Create: `frontend/src/components/molecules/MobileSortSelect.tsx`
- Create: `frontend/src/components/molecules/EmptyTableState.tsx`
- Create: `frontend/src/components/molecules/PeriodBar.spec.tsx`
- Create: `frontend/src/components/molecules/molecules.spec.tsx`

**Interfaces:**
- Consumes: `Atoms` (`Button`, `Input`, `Select`, `Label`, `Icon`, `StatusDot`), `isoDate`, `today` (`@/lib/formatters`), `SortState`, `parseSortSpec` (`@/lib/sorting`)
- Produces:
  - `PeriodFilter { from: string; to: string }`, `PeriodBar`
  - `FormField`, `SearchBar`, `KpiCard`, `AlertCard`, `StatusPill`, `SyncVisualState`, `SortableHeader`, `MobileSortSelect`, `SortOption`, `EmptyTableState`

- [ ] **Step 1: Escrever os testes que falham para `PeriodBar` e demais `Molecules`**

Criar `frontend/src/components/molecules/PeriodBar.spec.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PeriodBar } from './PeriodBar';

describe('PeriodBar', () => {
  it('computes month, 30d, and all presets accurately relative to referenceDate', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <PeriodBar
        period={{ from: '', to: '' }}
        onChange={onChange}
        referenceDate={new Date(2026, 11, 15)}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Este mês' }));
    expect(onChange).toHaveBeenLastCalledWith({ from: '2026-12-01', to: '2026-12-15' });

    await user.click(screen.getByRole('button', { name: '30 dias' }));
    expect(onChange).toHaveBeenLastCalledWith({ from: '2026-11-15', to: '2026-12-15' });

    await user.click(screen.getByRole('button', { name: 'Tudo' }));
    expect(onChange).toHaveBeenLastCalledWith({ from: '', to: '' });
  });
});
```

Criar `frontend/src/components/molecules/molecules.spec.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Input } from '@/components/atoms/Input';
import { AlertCard } from './AlertCard';
import { EmptyTableState } from './EmptyTableState';
import { FormField } from './FormField';
import { KpiCard } from './KpiCard';
import { SearchBar } from './SearchBar';
import { StatusPill } from './StatusPill';

describe('Molecules', () => {
  it('renders SearchBar, FormField, KpiCard, AlertCard, StatusPill, and EmptyTableState', async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const onClear = vi.fn();

    render(
      <div>
        <SearchBar value="" onChange={onSearch} placeholder="Buscar material..." />
        <FormField id="mat-name" label="Nome do material" error="Obrigatório">
          <Input id="mat-name" />
        </FormField>
        <KpiCard label="Faturamento" value="R$ 1.200,00" tone="pos" main subtitle="2 vendas" />
        <AlertCard title="Abaixo do mínimo" variant="danger">
          <span className="alert-tag">PEBD</span>
        </AlertCard>
        <StatusPill state="pending" text="Sincronizando…" />
        <table>
          <tbody>
            <EmptyTableState colSpan={4} message="Sem itens." hasActiveFilters onClearFilters={onClear} />
          </tbody>
        </table>
      </div>,
    );

    await user.type(screen.getByPlaceholderText('Buscar material...'), 'pebd');
    expect(onSearch).toHaveBeenCalled();
    expect(screen.getByLabelText('Nome do material')).toBeInTheDocument();
    expect(screen.getByText('Obrigatório')).toHaveClass('msg');
    expect(screen.getByText('R$ 1.200,00')).toHaveClass('pos');
    expect(screen.getByRole('alert')).toHaveClass('alert-card', 'alert-danger');
    expect(screen.getByText('Sincronizando…').closest('.status-pill')).toHaveAttribute('data-state', 'pending');

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Rodar o Vitest para verificar falha**

Run: `Set-Location frontend; npm test`
Expected: FAIL (`Cannot find module './PeriodBar'`, `'./AlertCard'`).

- [ ] **Step 3: Implementar todas as `Molecules`**

Criar `frontend/src/components/molecules/FormField.tsx`:
```tsx
import type { ReactNode } from 'react';
import { Label } from '@/components/atoms/Label';

export interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({ id, label, error, hint, className = '', children }: FormFieldProps) {
  return (
    <div className={className || undefined}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="hint">{hint}</p> : null}
      {error ? (
        <p className="msg" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
```

Criar `frontend/src/components/molecules/SearchBar.tsx`:
```tsx
import { Icon } from '@/components/atoms/Icon';
import { Input } from '@/components/atoms/Input';

export interface SearchBarProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}

export function SearchBar({ value, onChange, placeholder = 'Buscar...' }: SearchBarProps) {
  return (
    <div className="bar">
      <div className="search-box">
        <Icon name="search" />
        <Input
          id="q-search"
          type="search"
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}
```

Criar `frontend/src/components/molecules/PeriodBar.tsx`:
```tsx
import type { ReactNode } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { isoDate } from '@/lib/formatters';

export interface PeriodFilter {
  from: string;
  to: string;
}

export interface PeriodBarProps {
  period: PeriodFilter;
  onChange: (next: PeriodFilter) => void;
  rightSlot?: ReactNode;
  referenceDate?: Date;
}

export function PeriodBar({ period, onChange, rightSlot, referenceDate }: PeriodBarProps) {
  const applyPreset = (preset: 'month' | '30d' | 'all') => {
    const base = referenceDate ? new Date(referenceDate.getTime()) : new Date();
    const t = isoDate(base);
    if (preset === 'month') {
      onChange({ from: `${t.slice(0, 8)}01`, to: t });
      return;
    }
    if (preset === '30d') {
      const past = new Date(base.getTime());
      past.setDate(past.getDate() - 30);
      onChange({ from: isoDate(past), to: t });
      return;
    }
    onChange({ from: '', to: '' });
  };

  return (
    <div className="bar">
      <span>Período:</span>
      <Input
        type="date"
        aria-label="Data inicial"
        value={period.from}
        onChange={(event) => onChange({ ...period, from: event.target.value })}
      />
      <span>até</span>
      <Input
        type="date"
        aria-label="Data final"
        value={period.to}
        onChange={(event) => onChange({ ...period, to: event.target.value })}
      />
      <Button variant="secondary" onClick={() => applyPreset('month')}>
        Este mês
      </Button>
      <Button variant="secondary" onClick={() => applyPreset('30d')}>
        30 dias
      </Button>
      <Button variant="secondary" onClick={() => applyPreset('all')}>
        Tudo
      </Button>
      {rightSlot}
    </div>
  );
}
```

Criar `frontend/src/components/molecules/KpiCard.tsx`:
```tsx
export interface KpiCardProps {
  label: string;
  value: string;
  tone?: 'pos' | 'neg' | 'warn';
  subtitle?: string;
  main?: boolean;
}

export function KpiCard({ label, value, tone, subtitle, main = false }: KpiCardProps) {
  return (
    <div className={main ? 'kpi kpi-main' : 'kpi'}>
      <small>{label}</small>
      <b className={tone}>{value}</b>
      {subtitle ? <span className="sub">{subtitle}</span> : null}
    </div>
  );
}
```

Criar `frontend/src/components/molecules/AlertCard.tsx`:
```tsx
import type { ReactNode } from 'react';
import { Icon } from '@/components/atoms/Icon';

export interface AlertCardProps {
  title: string;
  variant?: 'warn' | 'danger';
  children?: ReactNode;
}

export function AlertCard({ title, variant = 'warn', children }: AlertCardProps) {
  const cls = variant === 'danger' ? 'alert-card alert-danger' : 'alert-card';
  return (
    <div className={cls} role="alert">
      <div className="alert-head">
        <Icon name="alert" />
        <span>{title}</span>
      </div>
      {children ? <div className="alert-tags">{children}</div> : null}
    </div>
  );
}
```

Criar `frontend/src/components/molecules/StatusPill.tsx`:
```tsx
import { StatusDot } from '@/components/atoms/StatusDot';

export type SyncVisualState = 'ok' | 'pending' | 'error';

export interface StatusPillProps {
  state: SyncVisualState;
  text: string;
}

export function StatusPill({ state, text }: StatusPillProps) {
  return (
    <div className="status-pill" data-state={state}>
      <StatusDot />
      <small aria-live="polite">{text}</small>
    </div>
  );
}
```

Criar `frontend/src/components/molecules/SortableHeader.tsx`:
```tsx
import type { SortState } from '@/lib/sorting';

export interface SortableHeaderProps {
  columnKey: string;
  label: string;
  alignRight?: boolean;
  sort: SortState | null;
  onToggle: (key: string) => void;
}

export function SortableHeader({
  columnKey,
  label,
  alignRight = false,
  sort,
  onToggle,
}: SortableHeaderProps) {
  const active = Boolean(sort && sort.key === columnKey);
  const indicator = active && sort ? (sort.dir === 1 ? '↑' : '↓') : '↕';
  const ariaSort = active && sort ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none';
  const classes = ['sortable', alignRight ? 'r' : '', active ? 'sorted' : '']
    .filter(Boolean)
    .join(' ');

  return (
    <th scope="col" className={classes} aria-sort={ariaSort}>
      <button type="button" className="sort-btn" onClick={() => onToggle(columnKey)}>
        <span>{label}</span>
        <span className="sort-ind" aria-hidden="true">
          {indicator}
        </span>
      </button>
    </th>
  );
}
```

Criar `frontend/src/components/molecules/MobileSortSelect.tsx`:
```tsx
import { Label } from '@/components/atoms/Label';
import { Select } from '@/components/atoms/Select';
import { parseSortSpec, type SortState } from '@/lib/sorting';

export interface SortOption {
  value: string;
  label: string;
}

export interface MobileSortSelectProps {
  id: string;
  sort: SortState | null;
  options: readonly SortOption[];
  onChange: (next: SortState | null) => void;
}

export function MobileSortSelect({ id, sort, options, onChange }: MobileSortSelectProps) {
  const currentValue = sort ? `${sort.key}:${sort.dir}` : '';
  return (
    <div className="mobile-sort">
      <Label htmlFor={id}>Ordenar por</Label>
      <Select id={id} value={currentValue} onChange={(e) => onChange(parseSortSpec(e.target.value))}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </Select>
    </div>
  );
}
```

Criar `frontend/src/components/molecules/EmptyTableState.tsx`:
```tsx
import { Button } from '@/components/atoms/Button';

export interface EmptyTableStateProps {
  colSpan: number;
  message: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
}

export function EmptyTableState({
  colSpan,
  message,
  hasActiveFilters = false,
  onClearFilters,
}: EmptyTableStateProps) {
  if (hasActiveFilters && onClearFilters) {
    return (
      <tr>
        <td colSpan={colSpan} className="empty">
          Nenhum resultado para os filtros ativos.{' '}
          <Button variant="secondary" size="sm" onClick={onClearFilters}>
            Limpar filtros
          </Button>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td colSpan={colSpan} className="empty">
        {message}
      </td>
    </tr>
  );
}
```

- [ ] **Step 4: Rodar os testes e o typecheck**

Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }`
Expected: PASS em todas as suítes e `0` erros no TypeScript.

- [ ] **Step 5: Commit**

```powershell
git add frontend/src/components/molecules
git commit -m "feat(frontend): add Atomic Design molecules for filters, KPIs, alerts, and table headers"
```

---

### Task 4: Atomic Design — Organismos de Dados Reutilizáveis (`DataTable` e `RankingCard`)

**Files:**
- Create: `frontend/src/components/organisms/DataTable.tsx`
- Create: `frontend/src/components/organisms/DataTable.spec.tsx`
- Create: `frontend/src/components/organisms/RankingCard.tsx`
- Create: `frontend/src/components/organisms/RankingCard.spec.tsx`

**Interfaces:**
- Consumes: `BarTrack` (`@/components/atoms/BarTrack`), `EmptyTableState`, `MobileSortSelect`, `SortableHeader`, `SortOption` (`@/components/molecules/*`), `sortRows`, `toggleSortState`, `SortState` (`@/lib/sorting`), `brl` (`@/lib/formatters`)
- Produces:
  - `DataTableColumn<T>`, `DataTableProps<T>`, `DataTable` (`@/components/organisms/DataTable`)
  - `RankingBarItem`, `RankingCardProps`, `RankingCard` (`@/components/organisms/RankingCard`)

- [ ] **Step 1: Escrever os testes que falham para `DataTable` e `RankingCard`**

Criar `frontend/src/components/organisms/DataTable.spec.tsx`:
```tsx
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type DataTableColumn } from './DataTable';

interface Row {
  id: string;
  name: string;
  stock: number;
}

const columns: DataTableColumn<Row>[] = [
  { key: 'name', header: 'Material', sortAccessor: (r) => r.name, isCardTitle: true, render: (r) => r.name },
  { key: 'stock', header: 'Saldo', alignRight: true, sortAccessor: (r) => r.stock, render: (r) => r.stock },
];

describe('DataTable', () => {
  it('sorts rows when clicking sortable headers and sets aria-sort', async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        tableId="mat"
        ariaLabel="Materiais"
        rows={[
          { id: '1', name: 'PP', stock: 90 },
          { id: '2', name: 'PEAD', stock: 20 },
        ]}
        columns={columns}
        rowKey={(r) => r.id}
        emptyMessage="Nenhum material."
      />,
    );

    const stockBtn = screen.getByRole('button', { name: /Saldo/i });
    await user.click(stockBtn);

    const bodyRows = screen.getAllByRole('row').slice(1);
    expect(within(bodyRows[0]).getByText('PEAD')).toBeInTheDocument();
    expect(within(bodyRows[1]).getByText('PP')).toBeInTheDocument();

    await user.click(stockBtn);
    const reversedRows = screen.getAllByRole('row').slice(1);
    expect(within(reversedRows[0]).getByText('PP')).toBeInTheDocument();
  });

  it('shows filter empty state and invokes onClearFilters', async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    render(
      <DataTable
        tableId="mat"
        ariaLabel="Materiais"
        rows={[]}
        columns={columns}
        rowKey={(r) => r.id}
        emptyMessage="Nenhum material."
        hasActiveFilters
        onClearFilters={onClear}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
```

Criar `frontend/src/components/organisms/RankingCard.spec.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RankingCard } from './RankingCard';

describe('RankingCard', () => {
  it('renders top 6 items sorted descending and formats values', () => {
    render(
      <RankingCard
        title="Vendas por cliente"
        items={[
          { label: 'Cliente B', value: 500 },
          { label: 'Cliente A', value: 1000 },
        ]}
      />,
    );
    expect(screen.getByText('Vendas por cliente')).toBeInTheDocument();
    const labels = screen.getAllByText(/Cliente/);
    expect(labels[0]).toHaveTextContent('Cliente A');
    expect(labels[1]).toHaveTextContent('Cliente B');
  });

  it('renders empty state when list has no items', () => {
    render(<RankingCard title="Perdas" items={[]} />);
    expect(screen.getByText('Sem dados no período.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar o Vitest para verificar falha**

Run: `Set-Location frontend; npm test`
Expected: FAIL (`Cannot find module './DataTable'`, `'./RankingCard'`).

- [ ] **Step 3: Implementar `DataTable.tsx` e `RankingCard.tsx`**

Criar `frontend/src/components/organisms/DataTable.tsx`:
```tsx
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { EmptyTableState } from '@/components/molecules/EmptyTableState';
import { MobileSortSelect, type SortOption } from '@/components/molecules/MobileSortSelect';
import { SortableHeader } from '@/components/molecules/SortableHeader';
import { sortRows, toggleSortState, type SortState } from '@/lib/sorting';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  dataLabel?: string;
  alignRight?: boolean;
  isAction?: boolean;
  isCardTitle?: boolean;
  truncate?: boolean;
  sortAccessor?: (row: T) => string | number | null | undefined;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  tableId: string;
  ariaLabel: string;
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  rowKey: (row: T) => string;
  defaultSort?: SortState | null;
  mobileSortOptions?: readonly SortOption[];
  emptyMessage: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
  footer?: ReactNode;
}

export function DataTable<T>({
  tableId,
  ariaLabel,
  rows,
  columns,
  rowKey,
  defaultSort = null,
  mobileSortOptions,
  emptyMessage,
  hasActiveFilters = false,
  onClearFilters,
  footer,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | null>(defaultSort);

  const accessors = useMemo(() => {
    const map: Record<string, (row: T) => string | number | null | undefined> = {};
    for (const col of columns) {
      if (col.sortAccessor) map[col.key] = col.sortAccessor;
    }
    return map;
  }, [columns]);

  const sortedRows = useMemo(() => sortRows(rows, sort, accessors), [rows, sort, accessors]);

  return (
    <>
      {mobileSortOptions && mobileSortOptions.length > 0 ? (
        <MobileSortSelect
          id={`sort-${tableId}`}
          sort={sort}
          options={mobileSortOptions}
          onChange={setSort}
        />
      ) : null}
      <div className="card tw tw-cards" tabIndex={0} role="region" aria-label={ariaLabel}>
        <table>
          <thead>
            <tr>
              {columns.map((col) =>
                col.sortAccessor ? (
                  <SortableHeader
                    key={col.key}
                    columnKey={col.key}
                    label={col.header}
                    alignRight={col.alignRight}
                    sort={sort}
                    onToggle={(key) => setSort((prev) => toggleSortState(prev, key))}
                  />
                ) : (
                  <th
                    key={col.key}
                    scope="col"
                    className={[col.alignRight ? 'r' : '', col.isAction ? 'act' : '']
                      .filter(Boolean)
                      .join(' ') || undefined}
                  >
                    {col.header}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {sortedRows.length > 0 ? (
              sortedRows.map((row) => (
                <tr key={rowKey(row)}>
                  {columns.map((col) => {
                    const tdClass = [
                      col.alignRight ? 'r' : '',
                      col.isAction ? 'act' : '',
                      col.isCardTitle ? 'card-title' : '',
                      col.truncate ? 'cut' : '',
                    ]
                      .filter(Boolean)
                      .join(' ');
                    const dataLabel = col.isAction ? undefined : (col.dataLabel ?? col.header);
                    return (
                      <td
                        key={col.key}
                        data-label={dataLabel || undefined}
                        className={tdClass || undefined}
                      >
                        {col.render(row)}
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <EmptyTableState
                colSpan={columns.length}
                message={emptyMessage}
                hasActiveFilters={hasActiveFilters}
                onClearFilters={onClearFilters}
              />
            )}
          </tbody>
          {sortedRows.length > 0 && footer ? <tfoot>{footer}</tfoot> : null}
        </table>
      </div>
    </>
  );
}
```

Criar `frontend/src/components/organisms/RankingCard.tsx`:
```tsx
import { BarTrack } from '@/components/atoms/BarTrack';
import { brl } from '@/lib/formatters';

export interface RankingBarItem {
  label: string;
  value: number;
}

export interface RankingCardProps {
  title: string;
  items: readonly RankingBarItem[];
  formatValue?: (value: number) => string;
  emptyText?: string;
}

export function RankingCard({
  title,
  items,
  formatValue = brl,
  emptyText = 'Sem dados no período.',
}: RankingCardProps) {
  const topSix = [...items].sort((a, b) => b.value - a.value).slice(0, 6);
  const max = topSix.length > 0 ? Math.max(...topSix.map((i) => Math.abs(i.value)), 1) : 1;

  return (
    <div className="card">
      <h2>{title}</h2>
      {topSix.length === 0 ? (
        <div className="empty">{emptyText}</div>
      ) : (
        topSix.map((item) => (
          <div key={item.label} className="br">
            <span title={item.label}>{item.label}</span>
            <BarTrack ratio={Math.abs(item.value) / max} />
            <b>{formatValue(item.value)}</b>
          </div>
        ))
      )}
    </div>
  );
}
```

- [ ] **Step 4: Rodar os testes e o typecheck**

Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }`
Expected: PASS em todas as suítes e `0` erros no TypeScript.

- [ ] **Step 5: Commit**

```powershell
git add frontend/src/components/organisms/DataTable.tsx frontend/src/components/organisms/DataTable.spec.tsx frontend/src/components/organisms/RankingCard.tsx frontend/src/components/organisms/RankingCard.spec.tsx
git commit -m "feat(frontend): add DataTable and RankingCard organisms"
```

---

### Task 5: Camada BFF de Sessão 1h (`HttpOnly`), Proxy `/api/backend/[...path]`, `middleware.ts` e `QueryProvider`

**Files:**
- Create: `frontend/src/lib/backend-proxy.ts`
- Create: `frontend/src/app/api/auth/login/route.ts`
- Create: `frontend/src/app/api/auth/logout/route.ts`
- Create: `frontend/src/app/api/auth/me/route.ts`
- Create: `frontend/src/app/api/backend/[...path]/route.ts`
- Create: `frontend/src/middleware.ts`
- Create: `frontend/src/lib/api-client.ts`
- Create: `frontend/src/lib/api-client.spec.ts`
- Create: `frontend/src/providers/query-provider.tsx`

**Interfaces:**
- Consumes: `SESSION_COOKIE_NAME`, `SESSION_MAX_AGE_SECONDS` (`@/lib/constants`), `ApiClientError` (`@/lib/api-errors`), `ApiErrorEnvelope`, `LoginResponse`, `SessionInfoResponse` (`@/types/contracts`), `SyncVisualState` (`@/components/molecules/StatusPill`)
- Produces:
  - `apiFetch<T>(path: string, init?: RequestInit): Promise<T>`, `authFetch<T>(path: string, init?: RequestInit): Promise<T>`, `setUnauthorizedHandler(fn: (() => void) | null)` (`@/lib/api-client`)
  - `QueryProvider`, `useSyncStatus(): { state: SyncVisualState; text: string }` (`@/providers/query-provider`)
  - Route Handlers: `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET|POST|PATCH|DELETE /api/backend/[...path]`

- [ ] **Step 1: Escrever os testes que falham para `api-client.ts`**

Criar `frontend/src/lib/api-client.spec.ts`:
```typescript
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from './api-errors';
import { apiFetch, setUnauthorizedHandler } from './api-client';

describe('apiFetch', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setUnauthorizedHandler(null);
  });

  it('calls /api/backend prefix with JSON headers and parses response', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([{ id: '1', name: 'PEBD' }]), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const data = await apiFetch<Array<{ id: string; name: string }>>('/materials');
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/backend/materials',
      expect.objectContaining({ method: 'GET' }),
    );
    expect(data).toEqual([{ id: '1', name: 'PEBD' }]);
  });

  it('throws ApiClientError with code and invokes unauthorized handler on 401', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ statusCode: 401, code: 'SESSION_EXPIRED', message: 'Expired' }),
        { status: 401, headers: { 'content-type': 'application/json' } },
      ),
    );

    await expect(apiFetch('/materials')).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 401,
      code: 'SESSION_EXPIRED',
    } satisfies Partial<ApiClientError>);

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});
```

- [ ] **Step 2: Rodar o Vitest para verificar falha**

Run: `Set-Location frontend; npm test`
Expected: FAIL (`Cannot find module './api-client'`).

- [ ] **Step 3: Implementar utilitário de proxy, Route Handlers BFF, `middleware.ts`, `api-client.ts` e `QueryProvider`**

Criar `frontend/src/lib/backend-proxy.ts`:
```typescript
import { SESSION_MAX_AGE_SECONDS } from './constants';

export function getBackendApiUrl(): string {
  return (process.env.BACKEND_API_URL || 'http://localhost:3001/api/v1').replace(/\/$/, '');
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function clearCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  };
}
```

Criar `frontend/src/app/api/auth/login/route.ts`:
```typescript
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { getBackendApiUrl, sessionCookieOptions } from '@/lib/backend-proxy';
import { SESSION_COOKIE_NAME } from '@/lib/constants';
import type { LoginResponse, SessionInfoResponse } from '@/types/contracts';

export async function POST(request: Request) {
  try {
    const body = await request.text();
    const upstream = await fetch(`${getBackendApiUrl()}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      cache: 'no-store',
    });

    const data = await upstream.json().catch(() => ({ message: 'Unexpected server response' }));

    if (!upstream.ok) {
      return NextResponse.json(data, { status: upstream.status });
    }

    const loginResult = data as LoginResponse;
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, loginResult.accessToken, sessionCookieOptions());

    const payload: SessionInfoResponse = {
      user: loginResult.user,
      expiresAt: loginResult.expiresAt,
    };
    return NextResponse.json(payload, { status: 200 });
  } catch {
    return NextResponse.json(
      { statusCode: 502, code: 'BAD_GATEWAY', message: 'Backend unavailable' },
      { status: 502 },
    );
  }
}
```

Criar `frontend/src/app/api/auth/logout/route.ts`:
```typescript
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { clearCookieOptions, getBackendApiUrl } from '@/lib/backend-proxy';
import { SESSION_COOKIE_NAME } from '@/lib/constants';

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    try {
      await fetch(`${getBackendApiUrl()}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
    } catch {
      // Ignore upstream errors on logout; always clear local cookie
    }
  }

  cookieStore.set(SESSION_COOKIE_NAME, '', clearCookieOptions());
  return NextResponse.json({ loggedOut: true }, { status: 200 });
}
```

Criar `frontend/src/app/api/auth/me/route.ts`:
```typescript
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { clearCookieOptions, getBackendApiUrl } from '@/lib/backend-proxy';
import { SESSION_COOKIE_NAME } from '@/lib/constants';

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { statusCode: 401, code: 'SESSION_EXPIRED', message: 'No active session' },
      { status: 401 },
    );
  }

  try {
    const upstream = await fetch(`${getBackendApiUrl()}/auth/me`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    const data = await upstream.json().catch(() => ({ message: 'Unexpected server response' }));

    if (upstream.status === 401) {
      cookieStore.set(SESSION_COOKIE_NAME, '', clearCookieOptions());
    }

    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { statusCode: 502, code: 'BAD_GATEWAY', message: 'Backend unavailable' },
      { status: 502 },
    );
  }
}
```

Criar `frontend/src/app/api/backend/[...path]/route.ts`:
```typescript
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { clearCookieOptions, getBackendApiUrl } from '@/lib/backend-proxy';
import { SESSION_COOKIE_NAME } from '@/lib/constants';

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return NextResponse.json(
      { statusCode: 401, code: 'SESSION_EXPIRED', message: 'No active session' },
      { status: 401 },
    );
  }

  const { path } = await context.params;
  const joinedPath = path.map(encodeURIComponent).join('/');
  const search = request.nextUrl.search || '';
  const targetUrl = `${getBackendApiUrl()}/${joinedPath}${search}`;

  const headers = new Headers();
  headers.set('Authorization', `Bearer ${token}`);
  const incomingContentType = request.headers.get('content-type');
  if (incomingContentType) {
    headers.set('Content-Type', incomingContentType);
  }

  const hasBody = !['GET', 'HEAD'].includes(request.method);
  const rawBody = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: rawBody,
      cache: 'no-store',
    });

    if (upstream.status === 401) {
      cookieStore.set(SESSION_COOKIE_NAME, '', clearCookieOptions());
    }

    const responseHeaders = new Headers();
    const contentType = upstream.headers.get('content-type');
    if (contentType) responseHeaders.set('Content-Type', contentType);
    const disposition = upstream.headers.get('content-disposition');
    if (disposition) responseHeaders.set('Content-Disposition', disposition);

    const buffer = await upstream.arrayBuffer();
    return new NextResponse(buffer, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json(
      { statusCode: 502, code: 'BAD_GATEWAY', message: 'Backend unavailable' },
      { status: 502 },
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
```

Criar `frontend/src/middleware.ts`:
```typescript
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME } from './lib/constants';

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (pathname === '/login') {
    if (hasSession && searchParams.get('reason') !== 'expired') {
      return NextResponse.redirect(new URL('/painel', request.url));
    }
    return NextResponse.next();
  }

  if (!hasSession) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

Criar `frontend/src/lib/api-client.ts`:
```typescript
import type { ApiErrorEnvelope } from '@/types/contracts';
import { ApiClientError } from './api-errors';

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(fn: (() => void) | null) {
  unauthorizedHandler = fn;
}

async function performFetch<T>(
  url: string,
  init: RequestInit = {},
  notifyUnauthorized = true,
): Promise<T> {
  const method = init.method ?? 'GET';
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, { ...init, method, headers });
  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const body = isJson ? await response.json().catch(() => null) : await response.text();

  if (!response.ok) {
    const envelope = (body && typeof body === 'object' ? body : null) as ApiErrorEnvelope | null;
    const rawMsg = envelope?.message;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : typeof rawMsg === 'string'
        ? rawMsg
        : `HTTP ${response.status}`;

    if (response.status === 401 && notifyUnauthorized && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiClientError(response.status, msg, envelope?.code);
  }

  return body as T;
}

export function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return performFetch<T>(`/api/backend${normalized}`, init, true);
}

export function authFetch<T>(
  path: string,
  init: RequestInit = {},
  notifyUnauthorized = false,
): Promise<T> {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return performFetch<T>(`/api/auth${normalized}`, init, notifyUnauthorized);
}
```

Criar `frontend/src/providers/query-provider.tsx`:
```tsx
'use client';

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
  useIsMutating,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { SyncVisualState } from '@/components/molecules/StatusPill';
import { setUnauthorizedHandler } from '@/lib/api-client';
import { ApiClientError } from '@/lib/api-errors';

interface SyncStatusValue {
  state: SyncVisualState;
  text: string;
}

const SyncStatusContext = createContext<SyncStatusValue>({
  state: 'ok',
  text: 'API conectada',
});

function SyncStatusBridge({
  lastOutcome,
  children,
}: {
  lastOutcome: 'idle' | 'saved' | 'error';
  children: ReactNode;
}) {
  const mutatingCount = useIsMutating();

  let value: SyncStatusValue = { state: 'ok', text: 'API conectada' };
  if (mutatingCount > 0) {
    value = { state: 'pending', text: 'Sincronizando…' };
  } else if (lastOutcome === 'error') {
    value = { state: 'error', text: 'Erro ao sincronizar' };
  } else if (lastOutcome === 'saved') {
    value = { state: 'ok', text: 'Salvo no servidor' };
  }

  return <SyncStatusContext.Provider value={value}>{children}</SyncStatusContext.Provider>;
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [lastOutcome, setLastOutcome] = useState<'idle' | 'saved' | 'error'>('idle');

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 15_000,
            retry: (failureCount, error) => {
              if (error instanceof ApiClientError && error.status === 401) return false;
              return failureCount < 1;
            },
          },
        },
        queryCache: new QueryCache(),
        mutationCache: new MutationCache({
          onSuccess: () => setLastOutcome('saved'),
          onError: () => setLastOutcome('error'),
        }),
      }),
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      queryClient.clear();
      router.replace('/login?reason=expired');
    });
    return () => setUnauthorizedHandler(null);
  }, [queryClient, router]);

  return (
    <QueryClientProvider client={queryClient}>
      <SyncStatusBridge lastOutcome={lastOutcome}>{children}</SyncStatusBridge>
    </QueryClientProvider>
  );
}

export function useSyncStatus(): SyncStatusValue {
  return useContext(SyncStatusContext);
}
```

- [ ] **Step 4: Rodar os testes e o typecheck**

Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }`
Expected: PASS em todas as suítes (incluindo `api-client.spec.ts`) e `0` erros no TypeScript.

- [ ] **Step 5: Commit**

```powershell
git add frontend/src/lib/backend-proxy.ts frontend/src/lib/api-client.ts frontend/src/lib/api-client.spec.ts frontend/src/app/api frontend/src/middleware.ts frontend/src/providers/query-provider.tsx
git commit -m "feat(frontend): add 1h HttpOnly BFF auth proxy, middleware, and TanStack Query provider"
```

---

### Task 6: Shell Organisms, Templates e as Rotas do App Router (`/login` + 12 Rotas Protegidas)

**Files:**
- Create: `frontend/src/features/auth/use-auth.ts`
- Create: `frontend/src/features/shell/period-context.tsx`
- Create: `frontend/src/features/shell/use-shell-badges.ts`
- Create: `frontend/src/components/organisms/LoginForm.tsx`
- Create: `frontend/src/components/organisms/AppHeader.tsx`
- Create: `frontend/src/components/organisms/MainNav.tsx`
- Create: `frontend/src/components/organisms/MainNav.spec.tsx`
- Create: `frontend/src/components/templates/AuthTemplate.tsx`
- Create: `frontend/src/components/templates/AppShellTemplate.tsx`
- Create: `frontend/src/components/templates/StagePlaceholderCard.tsx`
- Create: `frontend/src/app/layout.tsx`
- Create: `frontend/src/app/page.tsx`
- Create: `frontend/src/app/login/page.tsx`
- Create: `frontend/src/app/(protected)/layout.tsx`
- Create: `frontend/src/app/(protected)/painel/page.tsx`
- Create: `frontend/src/app/(protected)/estoque/page.tsx`
- Create: `frontend/src/app/(protected)/entradas/page.tsx`
- Create: `frontend/src/app/(protected)/consumo/page.tsx`
- Create: `frontend/src/app/(protected)/perdas/page.tsx`
- Create: `frontend/src/app/(protected)/producao/page.tsx`
- Create: `frontend/src/app/(protected)/vendas/page.tsx`
- Create: `frontend/src/app/(protected)/despesas/page.tsx`
- Create: `frontend/src/app/(protected)/creditos/page.tsx`
- Create: `frontend/src/app/(protected)/contas/page.tsx`
- Create: `frontend/src/app/(protected)/cadastros/page.tsx`
- Create: `frontend/src/app/(protected)/auditoria/page.tsx`

**Interfaces:**
- Consumes: `Atoms`, `Molecules`, `apiFetch`, `authFetch`, `translateApiError`, `QueryProvider`, `useSyncStatus`, `ThemeProvider`, `useTheme`, `TABS`, `THEME_KEY`
- Produces:
  - `useSession()`, `useLogin()`, `useLogout()` (`@/features/auth/use-auth`)
  - `PeriodProvider`, `usePeriod()` (`@/features/shell/period-context`)
  - `ShellBadgeCounts`, `useShellBadges()` (`@/features/shell/use-shell-badges`)
  - `LoginForm`, `AppHeader`, `MainNav`, `AuthTemplate`, `AppShellTemplate`, `StagePlaceholderCard`
  - Rotas completas do App Router (`/`, `/login` e as 12 rotas em `(protected)/*`)

- [ ] **Step 1: Escrever o teste que falha para `MainNav` (aba ativa, toggle mobile e 3 badges)**

Criar `frontend/src/components/organisms/MainNav.spec.tsx`:
```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { MainNav } from './MainNav';

describe('MainNav', () => {
  it('marks active route with aria-current="page", renders 3 alert badges, and toggles mobile drawer', async () => {
    const user = userEvent.setup();
    render(
      <MainNav
        activePath="/estoque"
        badges={{ lowStockCount: 2, openSalesCount: 4, openBillsCount: 5 }}
      />,
    );

    const activeLink = screen.getByRole('link', { name: /Estoque materiais/i });
    expect(activeLink).toHaveAttribute('aria-current', 'page');
    expect(activeLink).toHaveClass('on');

    expect(screen.getAllByTitle('2 abaixo do mínimo')[0]).toHaveTextContent('2');
    expect(screen.getByTitle('4 a receber')).toHaveTextContent('4');
    expect(screen.getByTitle('5 em aberto')).toHaveTextContent('5');

    const toggleBtn = screen.getByRole('button', { name: /Menu:/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
  });
});
```

- [ ] **Step 2: Rodar o Vitest para verificar falha**

Run: `Set-Location frontend; npm test`
Expected: FAIL (`Cannot find module './MainNav'`).

- [ ] **Step 3: Implementar os hooks `use-auth`, `period-context`, `use-shell-badges` e os componentes de Shell/Auth**

Criar `frontend/src/features/auth/use-auth.ts`:
```typescript
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { authFetch } from '@/lib/api-client';
import type { LoginPayload, SessionInfoResponse } from '@/types/contracts';

export const SESSION_QUERY_KEY = ['auth', 'me'] as const;

export function useSession() {
  return useQuery({
    queryKey: SESSION_QUERY_KEY,
    queryFn: () => authFetch<SessionInfoResponse>('/me', { method: 'GET' }, true),
    staleTime: 60_000,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: LoginPayload) =>
      authFetch<SessionInfoResponse>(
        '/login',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        false,
      ),
    onSuccess: (session) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, session);
      router.replace('/painel');
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => authFetch<{ loggedOut: boolean }>('/logout', { method: 'POST' }, false),
    onSettled: () => {
      queryClient.clear();
      router.replace('/login');
    },
  });
}
```

Criar `frontend/src/features/shell/period-context.tsx`:
```tsx
'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import type { PeriodFilter } from '@/components/molecules/PeriodBar';

interface PeriodContextValue {
  period: PeriodFilter;
  setPeriod: (next: PeriodFilter) => void;
  clearPeriod: () => void;
}

const PeriodContext = createContext<PeriodContextValue>({
  period: { from: '', to: '' },
  setPeriod: () => undefined,
  clearPeriod: () => undefined,
});

export function PeriodProvider({ children }: { children: ReactNode }) {
  const [period, setPeriod] = useState<PeriodFilter>({ from: '', to: '' });
  return (
    <PeriodContext.Provider
      value={{
        period,
        setPeriod,
        clearPeriod: () => setPeriod({ from: '', to: '' }),
      }}
    >
      {children}
    </PeriodContext.Provider>
  );
}

export function usePeriod(): PeriodContextValue {
  return useContext(PeriodContext);
}
```

Criar `frontend/src/features/shell/use-shell-badges.ts`:
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { CashflowResponseDto, MaterialDto } from '@/types/contracts';

export interface ShellBadgeCounts {
  lowStockCount: number;
  openSalesCount: number;
  openBillsCount: number;
}

export const MATERIALS_QUERY_KEY = ['materials'] as const;
export const CASHFLOW_BADGES_QUERY_KEY = ['payables', 'cashflow', 'all'] as const;

export function useShellBadges(): ShellBadgeCounts {
  const materialsQuery = useQuery({
    queryKey: MATERIALS_QUERY_KEY,
    queryFn: () => apiFetch<MaterialDto[]>('/materials'),
  });

  const cashflowQuery = useQuery({
    queryKey: CASHFLOW_BADGES_QUERY_KEY,
    queryFn: () => apiFetch<CashflowResponseDto>('/payables/cashflow'),
  });

  const lowStockCount = (materialsQuery.data ?? []).filter((m) => m.isLowStock).length;
  const items = cashflowQuery.data?.items ?? [];
  const openSalesCount = items.filter((item) => item.flow === 'RECEIVABLE').length;
  const openBillsCount = items.filter((item) => item.flow === 'PAYABLE').length;

  return {
    lowStockCount,
    openSalesCount,
    openBillsCount,
  };
}
```

Criar `frontend/src/components/organisms/LoginForm.tsx`:
```tsx
'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Label } from '@/components/atoms/Label';
import { useLogin } from '@/features/auth/use-auth';
import { translateApiError } from '@/lib/api-errors';

export interface LoginFormProps {
  initialError?: string;
}

export function LoginForm({ initialError = '' }: LoginFormProps) {
  const loginMutation = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorText, setErrorText] = useState(initialError);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorText('');
    try {
      await loginMutation.mutateAsync({ email: email.trim(), password });
    } catch (err) {
      setErrorText(translateApiError(err));
    }
  };

  return (
    <form className="auth-card" onSubmit={handleSubmit}>
      <h1>Entrar na Gestão Fabrica</h1>
      <p>Acesse seus dados sincronizados com o servidor.</p>

      <Label htmlFor="login-email">E-mail</Label>
      <Input
        id="login-email"
        name="email"
        type="email"
        autoComplete="username"
        required
        autoFocus
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <Label htmlFor="login-password">Senha</Label>
      <Input
        id="login-password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <Button variant="primary" type="submit" disabled={loginMutation.isPending}>
        {loginMutation.isPending ? 'Conectando…' : 'Entrar'}
      </Button>

      <div className="auth-error" id="login-error" role="alert">
        {errorText}
      </div>
    </form>
  );
}
```

Criar `frontend/src/components/organisms/AppHeader.tsx`:
```tsx
'use client';

import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { StatusPill, type SyncVisualState } from '@/components/molecules/StatusPill';
import { ThemeToggle } from '@/components/molecules/ThemeToggle';
import type { ThemeMode } from '@/lib/constants';

export interface AppHeaderProps {
  syncState: SyncVisualState;
  syncText: string;
  theme: ThemeMode;
  onCycleTheme: () => void;
  userLabel: string;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function AppHeader({
  syncState,
  syncText,
  theme,
  onCycleTheme,
  userLabel,
  onLogout,
  isLoggingOut = false,
}: AppHeaderProps) {
  return (
    <header className="top">
      <div className="brand">
        <span className="brand-icon" aria-hidden="true">
          <Icon name="brand" className="" />
        </span>
        <div>
          <h1>Gestão da Fábrica</h1>
          <p className="brand-sub">
            Gestão de matéria-prima reciclada, extrusão, corte/solda, vendas e despesas
          </p>
        </div>
      </div>

      <div className="top-actions">
        <StatusPill state={syncState} text={syncText} />
        <ThemeToggle theme={theme} onCycle={onCycleTheme} />
        <span className="user-label" id="user-label">
          {userLabel}
        </span>
        <Button variant="secondary" id="logout-btn" onClick={onLogout} disabled={isLoggingOut}>
          Sair
        </Button>
      </div>
    </header>
  );
}
```

Criar `frontend/src/components/organisms/MainNav.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { TabBadge } from '@/components/atoms/Badge';
import type { ShellBadgeCounts } from '@/features/shell/use-shell-badges';
import { TABS, type TabKey } from '@/lib/constants';

export interface MainNavProps {
  activePath: string;
  badges: ShellBadgeCounts;
}

function renderTabBadge(key: TabKey, badges: ShellBadgeCounts) {
  if (key === 'estoque' && badges.lowStockCount > 0) {
    return (
      <TabBadge
        count={badges.lowStockCount}
        tone="warn"
        title={`${badges.lowStockCount} abaixo do mínimo`}
      />
    );
  }
  if (key === 'vendas' && badges.openSalesCount > 0) {
    return (
      <TabBadge
        count={badges.openSalesCount}
        tone="warn"
        title={`${badges.openSalesCount} a receber`}
      />
    );
  }
  if (key === 'contas' && badges.openBillsCount > 0) {
    return (
      <TabBadge
        count={badges.openBillsCount}
        tone="neg"
        title={`${badges.openBillsCount} em aberto`}
      />
    );
  }
  return null;
}

export function MainNav({ activePath, badges }: MainNavProps) {
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
  }, [activePath]);

  const activeTab = TABS.find((t) => activePath.startsWith(t.href)) ?? TABS[0];

  return (
    <div className={navOpen ? 'nav-wrap open' : 'nav-wrap'} id="nav-wrap">
      <button
        type="button"
        className="nav-toggle"
        id="nav-toggle"
        aria-expanded={navOpen}
        aria-controls="nav"
        onClick={() => setNavOpen((prev) => !prev)}
      >
        <span className="nav-toggle-lbl">
          <span className="nav-toggle-cap">Menu:</span> <strong>{activeTab.label}</strong>
          {renderTabBadge(activeTab.key, badges)}
        </span>
        <span className="nav-toggle-ico" aria-hidden="true">
          {navOpen ? '✕' : '☰'}
        </span>
      </button>

      <nav id="nav" aria-label="Navegação principal">
        {TABS.map((tab) => {
          const isActive = activeTab.key === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              className={isActive ? 'on' : undefined}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => setNavOpen(false)}
            >
              <span>{tab.label}</span>
              {renderTabBadge(tab.key, badges)}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
```

Criar `frontend/src/components/templates/AuthTemplate.tsx`:
```tsx
import type { ReactNode } from 'react';

export function AuthTemplate({ children }: { children: ReactNode }) {
  return <main className="auth-root">{children}</main>;
}
```

Criar `frontend/src/components/templates/AppShellTemplate.tsx`:
```tsx
'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppHeader } from '@/components/organisms/AppHeader';
import { MainNav } from '@/components/organisms/MainNav';
import { useLogout, useSession } from '@/features/auth/use-auth';
import { useShellBadges } from '@/features/shell/use-shell-badges';
import { TABS } from '@/lib/constants';
import { useSyncStatus } from '@/providers/query-provider';
import { useTheme } from '@/providers/theme-provider';

export function AppShellTemplate({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/painel';
  const sessionQuery = useSession();
  const logoutMutation = useLogout();
  const badges = useShellBadges();
  const syncStatus = useSyncStatus();
  const { theme, cycleTheme } = useTheme();

  const activeTab = TABS.find((t) => pathname.startsWith(t.href)) ?? TABS[0];
  const userLabel = sessionQuery.data?.user.name || sessionQuery.data?.user.email || '';

  return (
    <div className="wrap" id="app-shell">
      <AppHeader
        syncState={syncStatus.state}
        syncText={syncStatus.text}
        theme={theme}
        onCycleTheme={cycleTheme}
        userLabel={userLabel}
        onLogout={() => logoutMutation.mutate()}
        isLoggingOut={logoutMutation.isPending}
      />
      <MainNav activePath={pathname} badges={badges} />
      <main id="view" aria-label={activeTab.label}>
        {children}
      </main>
    </div>
  );
}
```

Criar `frontend/src/components/templates/StagePlaceholderCard.tsx`:
```tsx
'use client';

import { PeriodBar } from '@/components/molecules/PeriodBar';
import { usePeriod } from '@/features/shell/period-context';

export interface StagePlaceholderCardProps {
  title: string;
  stage: 2 | 3 | 4;
  summary: string;
}

export function StagePlaceholderCard({ title, stage, summary }: StagePlaceholderCardProps) {
  const { period, setPeriod } = usePeriod();

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />
      <section className="card">
        <h2>{title}</h2>
        <p className="hint">{summary}</p>
        <p>
          Estrutura navegável pronta na <strong>Etapa 1</strong>. Os formulários e tabelas desta aba
          serão conectados na <strong>Etapa {stage}</strong> mantendo paridade 1:1 com a API.
        </p>
      </section>
    </>
  );
}
```

- [ ] **Step 4: Implementar `layout.tsx`, `/`, `/login` e as 12 rotas de `(protected)/*`**

Criar `frontend/src/app/layout.tsx`:
```tsx
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { THEME_KEY } from '@/lib/constants';
import { QueryProvider } from '@/providers/query-provider';
import { ThemeProvider } from '@/providers/theme-provider';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Gestão da Fábrica',
  description: 'Gestão de matéria-prima reciclada, extrusão, corte/solda, vendas e despesas',
};

const themeInitScript = `
(function() {
  try {
    var t = localStorage.getItem('${THEME_KEY}');
    if (t === 'light' || t === 'dark') {
      document.documentElement.dataset.theme = t;
    }
  } catch (_) {}
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
```

Criar `frontend/src/app/page.tsx`:
```tsx
import { redirect } from 'next/navigation';

export default function HomePage() {
  redirect('/painel');
}
```

Criar `frontend/src/app/login/page.tsx`:
```tsx
import { LoginForm } from '@/components/organisms/LoginForm';
import { AuthTemplate } from '@/components/templates/AuthTemplate';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const initialError =
    reason === 'expired' ? 'Sua sessão expirou. Entre novamente.' : '';

  return (
    <AuthTemplate>
      <LoginForm initialError={initialError} />
    </AuthTemplate>
  );
}
```

Criar `frontend/src/app/(protected)/layout.tsx`:
```tsx
import type { ReactNode } from 'react';
import { AppShellTemplate } from '@/components/templates/AppShellTemplate';
import { PeriodProvider } from '@/features/shell/period-context';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <PeriodProvider>
      <AppShellTemplate>{children}</AppShellTemplate>
    </PeriodProvider>
  );
}
```

Criar cada uma das 12 páginas de rota em `frontend/src/app/(protected)/*/page.tsx`:

`frontend/src/app/(protected)/painel/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function PainelPage() {
  return (
    <StagePlaceholderCard
      title="Painel"
      stage={4}
      summary="Visão consolidada de faturamento, gastos da fábrica, resultado operacional, alertas e rankings."
    />
  );
}
```

`frontend/src/app/(protected)/estoque/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function EstoquePage() {
  return (
    <StagePlaceholderCard
      title="Estoque materiais"
      stage={2}
      summary="Cadastro de matérias-primas, estoque mínimo, saldo atual e custo médio ponderado."
    />
  );
}
```

`frontend/src/app/(protected)/entradas/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function EntradasPage() {
  return (
    <StagePlaceholderCard
      title="Compras / Entradas"
      stage={2}
      summary="Registro de entradas de matéria-prima, frete/custos extras e controle de vencimento."
    />
  );
}
```

`frontend/src/app/(protected)/consumo/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function ConsumoPage() {
  return (
    <StagePlaceholderCard
      title="Consumo"
      stage={2}
      summary="Baixa de insumos enviados para extrusão, corte/solda e setores produtivos."
    />
  );
}
```

`frontend/src/app/(protected)/perdas/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function PerdasPage() {
  return (
    <StagePlaceholderCard
      title="Aparas e perdas"
      stage={2}
      summary="Controle de aparas reaproveitáveis e perdas definitivas valorizadas ao custo médio."
    />
  );
}
```

`frontend/src/app/(protected)/producao/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function ProducaoPage() {
  return (
    <StagePlaceholderCard
      title="Produção"
      stage={3}
      summary="Lotes produzidos por linha, metas, catálogo de produtos, estoque acabado e custo unitário."
    />
  );
}
```

`frontend/src/app/(protected)/vendas/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function VendasPage() {
  return (
    <StagePlaceholderCard
      title="Vendas"
      stage={3}
      summary="Faturamento de produtos acabados, descontos e acompanhamento de contas a receber."
    />
  );
}
```

`frontend/src/app/(protected)/despesas/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function DespesasPage() {
  return (
    <StagePlaceholderCard
      title="Gastos gerais"
      stage={4}
      summary="Lançamento de despesas operacionais e investimentos da fábrica."
    />
  );
}
```

`frontend/src/app/(protected)/creditos/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function CreditosPage() {
  return (
    <StagePlaceholderCard
      title="Crédito de sócio"
      stage={4}
      summary="Registro de aportes de sócios para capital de giro e investimentos."
    />
  );
}
```

`frontend/src/app/(protected)/contas/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function ContasPage() {
  return (
    <StagePlaceholderCard
      title="Caixa e contas"
      stage={4}
      summary="Fluxo de caixa unificado de contas a pagar e vendas a receber com baixa rápida."
    />
  );
}
```

`frontend/src/app/(protected)/cadastros/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function CadastrosPage() {
  return (
    <StagePlaceholderCard
      title="Planilha e backup"
      stage={4}
      summary="Exportação CSV/Excel, backup JSON v2/legado, migração do navegador e limpeza segura."
    />
  );
}
```

`frontend/src/app/(protected)/auditoria/page.tsx`:
```tsx
import { StagePlaceholderCard } from '@/components/templates/StagePlaceholderCard';

export default function AuditoriaPage() {
  return (
    <StagePlaceholderCard
      title="Histórico"
      stage={4}
      summary="Trilha de auditoria das alterações realizadas pela equipe."
    />
  );
}
```

- [ ] **Step 5: Rodar os testes unitários e o typecheck**

Run: `Set-Location frontend; npm test; if ($LASTEXITCODE -eq 0) { npm run typecheck }`
Expected: PASS em todas as suítes (incluindo `MainNav.spec.tsx`) e `0` erros no TypeScript.

- [ ] **Step 6: Commit**

```powershell
git add frontend/src/features frontend/src/components/organisms frontend/src/components/templates frontend/src/app
git commit -m "feat(frontend): add shell organisms, templates, login flow, and 12 App Router pages"
```

---

### Task 7: Suíte Playwright E2E de Paridade (Auth 1h, Badges Reais e Navegação) & Build de Produção

**Files:**
- Create: `frontend/playwright.config.ts`
- Create: `frontend/e2e/stage1-auth-and-shell.spec.ts`

**Interfaces:**
- Consumes: Rotas `/login` e `(protected)/*` rodando em `http://localhost:3100` conectadas ao backend NestJS em `http://localhost:3101/api/v1` + container `postgres_test` (`localhost:5433`).
- Produces: Verificação automatizada E2E dos 6 cenários de aceite da Etapa 1 + validação do `next build`.

- [ ] **Step 1: Instalar o navegador Chromium do Playwright**

Run: `Set-Location frontend; npx playwright install chromium`
Expected: Chromium instalado com código de saída `0`.

- [ ] **Step 2: Criar `playwright.config.ts` e `e2e/stage1-auth-and-shell.spec.ts`**

Criar `frontend/playwright.config.ts`:
```typescript
import { defineConfig, devices } from '@playwright/test';

const TEST_DB_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://factory:factory_test_password@localhost:5433/factory_mvp_test?schema=public';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45_000,
  use: {
    baseURL: 'http://localhost:3100',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npx prisma migrate deploy && npx ts-node prisma/seed.ts && npm run start',
      cwd: '../backend',
      url: 'http://localhost:3101/api/v1/health',
      reuseExistingServer: !process.env.CI,
      timeout: 90_000,
      env: {
        DATABASE_URL: TEST_DB_URL,
        JWT_SECRET: 'e2e-test-jwt-secret-key-minimum-32-chars',
        SESSION_TTL_SECONDS: '3600',
        PORT: '3101',
        CORS_ORIGIN: 'http://localhost:3100',
        INITIAL_ADMIN_NAME: 'Factory Admin',
        INITIAL_ADMIN_EMAIL: 'admin@factory.local',
        INITIAL_ADMIN_PASSWORD: 'ChangeMe123!',
      },
    },
    {
      command: 'npx next dev --port 3100',
      cwd: '.',
      url: 'http://localhost:3100/login',
      reuseExistingServer: !process.env.CI,
      timeout: 90_000,
      env: {
        BACKEND_API_URL: 'http://localhost:3101/api/v1',
      },
    },
  ],
});
```

Criar `frontend/e2e/stage1-auth-and-shell.spec.ts`:
```typescript
import { expect, test } from '@playwright/test';

const API_URL = 'http://localhost:3101/api/v1';
const ADMIN_EMAIL = 'admin@factory.local';
const ADMIN_PASSWORD = 'ChangeMe123!';

async function resetBackendOperationalData() {
  const loginRes = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  const { accessToken } = (await loginRes.json()) as { accessToken: string };

  await fetch(`${API_URL}/backups/reset`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ confirm: 'RESET_ALL_DATA' }),
  });

  return accessToken;
}

test.describe('Stage 1 — Auth 1h, Live Shell Badges & 12-Tab Navigation', () => {
  test.beforeEach(async () => {
    await resetBackendOperationalData();
  });

  test('redirects anonymous users from /painel to /login and translates invalid login errors', async ({
    page,
  }) => {
    await page.goto('/painel');
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel('E-mail').fill(ADMIN_EMAIL);
    await page.getByLabel('Senha').fill('WrongPassword999!');
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page.locator('#login-error')).toHaveText(
      'E-mail ou senha inválidos, ou usuário inativo.',
    );
    await expect(page).toHaveURL(/\/login$/);
  });

  test('logs in, renders user & live badges from API, navigates desktop + mobile, and logs out', async ({
    page,
  }) => {
    const token = await resetBackendOperationalData();

    // Seed 1 low-stock material, 1 unpaid expense, and 1 unpaid sale directly via API
    await fetch(`${API_URL}/materials`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'PEBD Reciclado', unit: 'kg', minStock: 100 }),
    });
    await fetch(`${API_URL}/expenses`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: '2026-12-03',
        kind: 'OPERATIONAL',
        category: 'Energia',
        description: 'Conta de luz',
        amount: 350,
        isPaid: false,
        dueDate: '2026-12-10',
      }),
    });
    await fetch(`${API_URL}/sales`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: '2026-12-03',
        productName: 'Saco 100L',
        unit: 'pct',
        quantity: 10,
        unitPrice: 25,
        discount: 0,
        isPaid: false,
        dueDate: '2026-12-12',
      }),
    });

    await page.goto('/login');
    await page.getByLabel('E-mail').fill(ADMIN_EMAIL);
    await page.getByLabel('Senha').fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Entrar' }).click();

    await expect(page).toHaveURL(/\/painel$/);
    await expect(page.locator('#user-label')).toHaveText('Factory Admin');
    await expect(page.locator('.status-pill')).toContainText('API conectada');

    // Verify all 3 real-time badges in MainNav
    const nav = page.getByRole('navigation', { name: 'Navegação principal' });
    await expect(nav.getByTitle('1 abaixo do mínimo')).toHaveText('1');
    await expect(nav.getByTitle('1 a receber')).toHaveText('1');
    await expect(nav.getByTitle('1 em aberto')).toHaveText('1');

    // Desktop navigation across routes
    await nav.getByRole('link', { name: /Estoque materiais/i }).click();
    await expect(page).toHaveURL(/\/estoque$/);
    await expect(page.locator('main#view')).toHaveAttribute('aria-label', 'Estoque materiais');

    // Mobile drawer navigation
    await page.setViewportSize({ width: 390, height: 844 });
    const navToggle = page.locator('#nav-toggle');
    await expect(navToggle).toBeVisible();
    await navToggle.click();
    await nav.getByRole('link', { name: /Histórico/i }).click();
    await expect(page).toHaveURL(/\/auditoria$/);

    // Logout revokes session and blocks protected routes
    await page.locator('#logout-btn').click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/painel');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('redirects to /login?reason=expired with pt-BR message when session token is invalid', async ({
    page,
    context,
  }) => {
    await context.addCookies([
      {
        name: 'factory_session',
        value: 'invalid-or-expired-jwt-token',
        domain: 'localhost',
        path: '/',
        httpOnly: true,
      },
    ]);

    await page.goto('/painel');
    await expect(page).toHaveURL(/\/login\?reason=expired$/);
    await expect(page.locator('#login-error')).toHaveText(
      'Sua sessão expirou. Entre novamente.',
    );
  });
});
```

- [ ] **Step 3: Garantir que `postgres_test` está rodando via Docker, executar o build de produção e rodar a suíte E2E**

Subir o banco de teste no Docker da raiz (caso ainda não esteja ativo):
Run: `docker compose up -d postgres_test`
Expected: Container `factory_mvp_db_test` saudável (`healthy`).

Executar `next build` em `frontend/` para validar compilação de produção:
Run: `Set-Location frontend; npm run build`
Expected: Build concluído com código `0` e todas as rotas compiladas sem erro.

Executar a suíte Playwright E2E:
Run: `Set-Location frontend; npm run test:e2e`
Expected: `3 passed` em `stage1-auth-and-shell.spec.ts`.

Verificar que nenhum arquivo legado na raiz foi alterado:
Run: `git status --short index.html style.css app.js js banco-fabrica.json`
Expected: Saída vazia (zero arquivos legados modificados).

- [ ] **Step 4: Commit final da Etapa 1**

```powershell
git add frontend/playwright.config.ts frontend/e2e/stage1-auth-and-shell.spec.ts
git commit -m "test(frontend): add Playwright E2E suite for 1h auth, live shell badges, and 12-tab navigation"
```
