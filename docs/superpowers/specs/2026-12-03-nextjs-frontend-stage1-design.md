# Especificação de Design — Migração Frontend Next.js (Arquitetura Geral & Etapa 1)

**Data:** 2026-12-03  
**Escopo:** Estratégia Anti-Regressão em 4 Etapas + Design Detalhado da Etapa 1 (Fundação, Atomic Design, Sessão 1h e Shell das 12 Rotas)  
**Stack:** Next.js (App Router + TypeScript), Tailwind CSS + CSS Custom Properties (`style.css`), TanStack Query v5, `openapi-typescript`, Vitest + React Testing Library, Playwright

---

## 1. Contexto, Premissas e Estratégia Zero-Regressão

O repositório já possui um backend monolítico modular completo em **NestJS + Prisma + PostgreSQL 16** (`backend/`, API `/api/v1` na porta `3001`) e um protótipo funcional em **HTML/CSS/JS Vanilla** na raiz (`index.html`, `style.css`, `app.js`, `js/`) com **12 abas operacionais**.

### Decisões Consolidadas
1. **Paridade Funcional e Visual 1:1 Primeiro:** O objetivo da migração é reproduzir com fidelidade 100% das 12 abas, regras de negócio, travas de formulário, temas (`Auto` / `Claro` / `Escuro`), responsividade mobile e impressão PDF antes de introduzir novas funcionalidades (como tela de Gestão de Usuários).
2. **PostgreSQL + API NestJS como Fonte Única:** Todo estado operacional vem diretamente dos endpoints REST `/api/v1` (eliminando a fila legada de diff em memória do `js/api.js` e o modo arquivo JSON local). O `localStorage` permanece apenas para:
   - Preferência de tema (`fabrica-gastos-theme`);
   - Leitura pontual da chave legada `fabrica-gastos-v1` no botão *"Migrar dados deste navegador"* da aba Planilha e backup (Etapa 4).
3. **Convivência Side-by-Side (Raiz Intocada):** Nenhum arquivo HTML/CSS/JS da raiz será modificado ou removido durante as Etapas 1 a 3. O novo app viverá isolado em `frontend/` (porta `3000`), permitindo rodar o protótipo antigo em paralelo (ex.: porta `3002`) sobre o mesmo banco para comparação visual e numérica lado a lado (*oráculo vivo*).
4. **Arquitetura de Componentes em Atomic Design:** Organização estrita em `atoms`, `molecules`, `organisms`, `templates` e `app` (Pages), impedindo acoplamento de chamadas de API em componentes visuais básicos.
5. **Naming 100% em Inglês (Código & Rotas URL):** Seguindo a convenção do backend, todas as rotas de URL (`/dashboard`, `/materials`, `/expenses`, etc.), pastas, nomes de arquivos, componentes, variáveis e funções seguem nomenclatura 100% em inglês; apenas os textos/rótulos exibidos ao usuário final permanecem em Português (`pt-BR`).

---

## 2. Roadmap de Decomposição em 4 Etapas

Para evitar PRs gigantes e garantir validação incremental sem regressões, a migração espelha a divisão em 4 etapas usada no backend (`docs/README.md`). Cada etapa possui seu próprio ciclo de *especificação → plano → implementação → testes*:

| Etapa | Escopo Funcional | Rotas Entregues |
| :--- | :--- | :--- |
| **Etapa 1 *(este documento)*** | Setup `frontend/`, Tokens CSS/Tailwind + Print, Tipos OpenAPI, Auth Cookie `HttpOnly` (1h) + Proxy BFF, Biblioteca Base em Atomic Design, `AppShellTemplate` com os 3 badges reais no menu + cascas das 12 rotas | `/login`, `/` → `/dashboard` e estrutura navegável das 12 rotas |
| **Etapa 2** | Ciclo de Matéria-Prima e Estoque Transacional (cadastros, custo médio, travas de saldo, vencimento vinculado a status pago) | `/materials`, `/material-entries`, `/material-consumptions`, `/material-losses` |
| **Etapa 3** | Produção Industrial e Comercial (lotes por linha, atingimento de meta, catálogo de produtos com cascata, estoque acabado, custo unitário por setor e vendas com desconto/recebíveis) | `/productions`, `/sales` |
| **Etapa 4** | Financeiro, Painel Executivo (12 KPIs + alertas + 8 rankings + impressão PDF), Planilha/Backups (CSV, JSON v2/legado, migração `localStorage`, reset), Histórico de Auditoria e Cutover E2E | `/expenses`, `/partner-credits`, `/cashflow`, `/dashboard`, `/backups`, `/audit-logs` |

---

## 3. Arquitetura de Diretórios (`frontend/`) — Atomic Design

```text
frontend/
├── package.json
├── next.config.ts
├── tsconfig.json
├── vitest.config.ts
├── playwright.config.ts
├── .env.example                      # BACKEND_API_URL=http://localhost:3001/api/v1
└── src/
    ├── types/
    │   └── api.d.ts                  # Gerado via openapi-typescript de /api/docs-json
    ├── styles/
    │   └── globals.css               # Variáveis :root / [data-theme], Tailwind e @media print
    ├── lib/
    │   ├── api-client.ts             # Cliente browser tipado chamando /api/backend/...
    │   ├── api-errors.ts             # Tradução centralizada de códigos de erro da API para pt-BR
    │   ├── formatters.ts             # formatCurrency(), formatNumber(), formatDate(), formatIsoDate(), todayIso(), getDueStatus()
    │   ├── sorting.ts                # sortRows() compatível com pt-BR numeric collation
    │   └── constants.ts              # Definição canônica das 12 TABS, temas e chaves de storage
    ├── providers/
    │   ├── query-provider.tsx        # QueryClientProvider + rastreamento global de mutações p/ StatusPill
    │   └── theme-provider.tsx        # Ciclo auto -> light -> dark persistido em fabrica-gastos-theme
    ├── features/
    │   ├── auth/                     # Hooks useSession(), useLogin(), useLogout()
    │   └── shell/                    # Hook useShellBadges() + estado compartilhado de período (from/to)
    ├── components/
    │   ├── atoms/
    │   │   ├── Button.tsx            # Variantes: primary ('p'), secondary ('s'), danger ('x'), size 'sm'
    │   │   ├── Input.tsx             # Input padronizado (text, number, date, search, email, password)
    │   │   ├── Select.tsx            # Select padronizado
    │   │   ├── Textarea.tsx          # Textarea padronizado
    │   │   ├── Label.tsx             # Label semântico conectado via htmlFor
    │   │   ├── Badge.tsx             # Variantes: default, pos, neg, warn, muted + TabBadge numérico
    │   │   ├── Icon.tsx              # Ícones SVG vetoriais (brand, search, alert, print, csv)
    │   │   ├── StatusDot.tsx         # Indicador visual (ok, pending, error)
    │   │   └── BarTrack.tsx          # Barra proporcional usada nos cards de ranking
    │   ├── molecules/
    │   │   ├── FormField.tsx         # Composição Label + controle + mensagem de erro/dica + id único
    │   │   ├── SearchBar.tsx         # Ícone de busca + input controlado com limpeza rápida
    │   │   ├── PeriodBar.tsx         # Datas de/até + atalhos Este mês, 30 dias, Tudo + slot extra à direita
    │   │   ├── KpiCard.tsx           # Título, valor principal colorido, subtítulo opcional e destaque main
    │   │   ├── AlertCard.tsx         # Alerta (warn ou danger) com cabeçalho, lista de tags e ação opcional
    │   │   ├── StatusPill.tsx        # StatusDot + mensagem aria-live="polite" ("API conectada", etc.)
    │   │   ├── SortableHeader.tsx    # <th aria-sort> com botão de alternância ascendente/descendente
    │   │   ├── MobileSortSelect.tsx  # Seletor "Ordenar por" visível em telas menores
    │   │   ├── EmptyTableState.tsx   # Linha vazia contextual + botão "Limpar filtros" quando há filtro ativo
    │   │   └── ThemeToggle.tsx       # Botão "Tema: Auto | Claro | Escuro"
    │   ├── organisms/
    │   │   ├── AppHeader.tsx         # Marca da fábrica + StatusPill + ThemeToggle + Nome do usuário + Sair
    │   │   ├── MainNav.tsx           # Barra horizontal desktop + menu retrátil mobile com os 3 TabBadges
    │   │   ├── DataTable.tsx         # Tabela responsiva (.tw-cards com data-label) + ordenação + tfoot opcional
    │   │   ├── RankingCard.tsx       # Card com lista top-6 de BarTrack ou estado vazio
    │   │   └── LoginForm.tsx         # Card de login com validação, estado "Conectando…" e alerta de erro
    │   └── templates/
    │       ├── AuthTemplate.tsx      # Container centralizado de tela cheia para autenticação
    │       └── AppShellTemplate.tsx  # Container .wrap com AppHeader, MainNav e <main aria-label={aba}>
    ├── middleware.ts                 # Guarda de rotas (redireciona não autenticados para /login)
    └── app/
        ├── layout.tsx                # RootLayout (lang="pt-BR", ThemeProvider, QueryProvider)
        ├── page.tsx                  # Redireciona '/' para '/dashboard'
        ├── login/
        │   └── page.tsx              # Página pública de login (usa AuthTemplate + LoginForm)
        ├── api/
        │   ├── auth/
        │   │   ├── login/route.ts    # Autentica no NestJS e grava cookie HttpOnly (maxAge=3600)
        │   │   ├── logout/route.ts   # Revoga sessão no NestJS e limpa cookie HttpOnly
        │   │   └── me/route.ts       # Valida sessão ativa usando o cookie HttpOnly
        │   └── backend/
        │       └── [...path]/route.ts# Proxy BFF: anexa Bearer token do cookie e repassa ao NestJS
        └── (protected)/
            ├── layout.tsx                    # Valida sessão inicial e envolve filhos com AppShellTemplate
            ├── dashboard/page.tsx            # Casca navegável na Etapa 1 (implementação completa na Etapa 4)
            ├── materials/page.tsx            # Casca navegável na Etapa 1 (implementação completa na Etapa 2)
            ├── material-entries/page.tsx     # Casca navegável na Etapa 1 (implementação completa na Etapa 2)
            ├── material-consumptions/page.tsx# Casca navegável na Etapa 1 (implementação completa na Etapa 2)
            ├── material-losses/page.tsx      # Casca navegável na Etapa 1 (implementação completa na Etapa 2)
            ├── productions/page.tsx          # Casca navegável na Etapa 1 (implementação completa na Etapa 3)
            ├── sales/page.tsx                # Casca navegável na Etapa 1 (implementação completa na Etapa 3)
            ├── expenses/page.tsx             # Casca navegável na Etapa 1 (implementação completa na Etapa 4)
            ├── partner-credits/page.tsx      # Casca navegável na Etapa 1 (implementação completa na Etapa 4)
            ├── cashflow/page.tsx             # Casca navegável na Etapa 1 (implementação completa na Etapa 4)
            ├── backups/page.tsx              # Casca navegável na Etapa 1 (implementação completa na Etapa 4)
            └── audit-logs/page.tsx           # Casca navegável na Etapa 1 (implementação completa na Etapa 4)
```

> **Comportamento das 12 páginas em `(protected)/*/page.tsx` na Etapa 1:** Cada rota renderiza um card padronizado exibindo o título da aba, a etapa do roadmap em que seu CRUD/relatório será conectado (Etapa 2, 3 ou 4) e integra o `<main aria-label={tituloDaAba}>` do `AppShellTemplate`, permitindo validar 100% da navegação, foco, responsividade e proteção de sessão já nos testes E2E da Etapa 1.

### Regras de Fronteira do Atomic Design
- **`atoms/` e `molecules/`:** Proibido importar `useQuery`, `useMutation`, `next/navigation` (exceto links puros quando aplicável) ou `apiClient`. Recebem dados e callbacks exclusivamente via `props` tipadas.
- **`organisms/`:** Podem compor átomos e moléculas complexas (`DataTable`, `RankingCard`, `LoginForm`), continuando desacoplados de rotas específicas sempre que reutilizáveis; `AppHeader` e `MainNav` recebem dados do shell via props ou hooks dedicados de `features/shell`.
- **`templates/`:** Definem apenas estrutura espacial, landmarks de acessibilidade (`<header>`, `<nav>`, `<main>`) e comportamento de impressão (`@media print`).
- **`app/` (Pages) & `features/`:** Concentram busca de dados (TanStack Query), mutações, invalidação de cache e estado de filtros.

---

## 4. Design System, Temas e Responsividade (`globals.css` + Tailwind)

Para garantir zero regressão visual, todas as variáveis CSS de `style.css` são preservadas literalmente em `src/styles/globals.css` e expostas como tokens semânticos no Tailwind v4 (`@theme`):

- **Tokens de Cor e Superfície:** `--bg`, `--surface`, `--card`, `--tx`, `--mu`, `--bd`, `--bd-strong`, `--ac`, `--ac-hover`, `--acx`, `--ac-soft`, `--gn`, `--gn-soft`, `--rd`, `--rd-soft`, `--wn`, `--wn-soft`, `--shadow-sm`, `--radius` (`12px`), `--radius-sm` (`8px`).
- **Ciclo de Tema (`ThemeProvider`):**
  - Chave no `localStorage`: `fabrica-gastos-theme` (compatível com o protótipo atual).
  - Ciclo idêntico ao botão atual: `auto` (`Tema: Auto`, remove `data-theme` do `<html>` respeitando `prefers-color-scheme`) → `light` (`Tema: Claro`, `data-theme="light"`) → `dark` (`Tema: Escuro`, `data-theme="dark"`).
  - Script inline mínimo no `<head>` do `RootLayout` aplica `data-theme` antes da hidratação para evitar *flash* de tema claro no modo escuro.
- **Tabelas Responsivas e Impressão:**
  - `DataTable` preserva o padrão de transformação em cards no mobile (`@media (max-width: 720px)`) usando o atributo `data-label` em cada `<td>`, acompanhado do `MobileSortSelect`.
  - `@media print` oculta `AppHeader`, `MainNav`, barras de filtro e botões de ação, mantendo apenas títulos, KPIs, alertas e tabelas limpas para exportação em PDF pelo navegador.

---

## 5. Autenticação de 1 Hora, Proxy BFF e Fluxo de Dados

### 5.1 Cookie de Sessão e Variáveis de Ambiente
- Variável de servidor em `frontend/.env`: `BACKEND_API_URL=http://localhost:3001/api/v1` (apenas server-side; o navegador fala sempre com `/api/...` na mesma origem).
- Nome do cookie: `factory_session`
  - Flags: `HttpOnly: true`, `SameSite: 'lax'`, `Path: '/'`, `Secure: process.env.NODE_ENV === 'production'`, `Max-Age: 3600` (1 hora exata, alinhado a `SESSION_TTL_SECONDS` do backend).

### 5.2 Fluxo das Rotas BFF (`src/app/api/...`)
1. **`POST /api/auth/login`:**
   - Encaminha `{ email, password }` para `${BACKEND_API_URL}/auth/login`.
   - Em `200 OK`: extrai `accessToken`, define o cookie `factory_session` (`HttpOnly`) e retorna `{ user, expiresAt }` ao cliente.
   - Em erro (`401`, `429`, etc.): repassa status e corpo JSON padronizado sem gravar cookie.
2. **`GET /api/auth/me`:**
   - Lê `factory_session`; se ausente, retorna `401 { code: 'SESSION_EXPIRED' }`.
   - Chama `${BACKEND_API_URL}/auth/me` com `Authorization: Bearer <token>`. Se o NestJS retornar `401`, apaga o cookie `factory_session` na resposta e devolve `401`.
3. **`POST /api/auth/logout`:**
   - Se houver `factory_session`, chama `${BACKEND_API_URL}/auth/logout` (ignorando falha caso já expirado), apaga o cookie `factory_session` e retorna `{ loggedOut: true }`.
4. **`ALL /api/backend/[...path]`:**
   - Proxy transparente para `GET`, `POST`, `PATCH`, `DELETE` em `${BACKEND_API_URL}/${path}?${searchParams}`.
   - Injeta `Authorization: Bearer <token>` a partir do cookie `factory_session`.
   - Preserva `Content-Type` e `Content-Disposition` (suportando tanto JSON quanto downloads binários/texto de `/backups/export-csv` e `/backups/export-json`).
   - Se o NestJS responder `401`, limpa automaticamente o cookie `factory_session` antes de devolver `401` ao cliente.

### 5.3 Guarda de Navegação e Expiração Estrita de 1 Hora
- **`src/middleware.ts`:**
  - Rotas protegidas (`/dashboard`, `/materials`, `/material-entries`, `/material-consumptions`, `/material-losses`, `/productions`, `/sales`, `/expenses`, `/partner-credits`, `/cashflow`, `/backups`, `/audit-logs` e `/`): se o cookie `factory_session` não existir, redireciona para `/login`.
  - Rota `/login`: se `factory_session` existir e não houver `?reason=expired`, redireciona para `/dashboard`.
- **Interceptador Global no Cliente (`api-client.ts`):**
  - Qualquer resposta `401` em chamadas client-side limpa o cache do `QueryClient` e redireciona imediatamente para `/login?reason=expired`, onde `LoginForm` exibe o alerta `"Sua sessão expirou. Entre novamente."` (paridade exata com `js/api.js`).

### 5.4 Badges em Tempo Real e Filtros de Navegação no Shell
- **As 12 Rotas Canônicas em Inglês (`TABS` — URL em inglês, label UI em `pt-BR`):**
  1. `/dashboard` — `Painel`
  2. `/materials` — `Estoque materiais` *(badge `warn`: qtd de materiais abaixo/igual ao mínimo)*
  3. `/material-entries` — `Compras / Entradas`
  4. `/material-consumptions` — `Consumo`
  5. `/material-losses` — `Aparas e perdas`
  6. `/productions` — `Produção`
  7. `/sales` — `Vendas` *(badge `warn`: qtd de vendas não recebidas)*
  8. `/expenses` — `Gastos gerais`
  9. `/partner-credits` — `Crédito de sócio`
  10. `/cashflow` — `Caixa e contas` *(badge `neg`: soma de compras + despesas não pagas)*
  11. `/backups` — `Planilha e backup`
  12. `/audit-logs` — `Histórico`
- **Cálculo dos 3 Badges (`useShellBadges`):**
  - Consulta `GET /api/backend/materials` → conta itens com `isLowStock === true` (`materials`).
  - Consulta `GET /api/backend/payables/cashflow` (sem filtro de período) → conta itens com `flow === 'RECEIVABLE'` (`sales`) e itens com `flow === 'PAYABLE'` (`cashflow`).
  - Ambas as queries são invalidadas automaticamente após qualquer mutação nas Etapas 2 a 4.
- **Estado de Período e Busca:**
  - O filtro de período (`from` e `to`) vive em um contexto leve do `(protected)/layout.tsx` (persistindo ao navegar entre abas, exatamente como `P` em `state.js`).
  - A busca textual (`q`) é local por página (resetando ao trocar de aba, exatamente como `Q = ''` em `go(t)` no `app.js`).
- **`StatusPill` Global:**
  - Observa `useIsMutating()` e estado de erro da última mutação no `QueryProvider`:
    - Padrão autenticado: `data-state="ok"` → `"API conectada"` (ou `"Salvo no servidor"` após mutação bem-sucedida).
    - Mutação em voo: `data-state="pending"` → `"Sincronizando…"`.
    - Falha na mutação: `data-state="error"` → `"Erro ao sincronizar"`.

---

## 6. Dicionário de Tradução de Erros (`src/lib/api-errors.ts`)

Como o backend retorna mensagens em inglês acompanhadas de `code`, `translateApiError(error)` converte todos os códigos conhecidos para mensagens em português claro:

| Código da API (`code`) | Mensagem exibida em Português (`pt-BR`) |
| :--- | :--- |
| `INVALID_CREDENTIALS` | E-mail ou senha inválidos, ou usuário inativo. |
| `SESSION_EXPIRED` / `UNAUTHORIZED` | Sua sessão expirou. Entre novamente. |
| `EMAIL_ALREADY_IN_USE` | Este endereço de e-mail já está em uso. |
| `MATERIAL_HAS_MOVEMENTS` | Não é possível excluir este material pois já existem movimentações vinculadas. |
| `PRODUCT_ALREADY_EXISTS` | Já existe um produto cadastrado com este nome. |
| `INSUFFICIENT_MATERIAL_STOCK` | Saldo em estoque insuficiente para realizar esta baixa. |
| `NEGATIVE_STOCK_NOT_ALLOWED` | Operação bloqueada: deixaria o saldo do material negativo. |
| `DISCOUNT_EXCEEDS_GROSS_TOTAL` | O desconto não pode ser maior que o valor bruto da venda. |
| `INVALID_BACKUP_PAYLOAD` | O arquivo selecionado não é um backup JSON válido. |
| `INVALID_BACKUP_REFERENCE` | O backup contém registros apontando para um material inexistente. |
| `INVALID_CONFIRMATION` | Confirmação de segurança inválida para apagar os dados. |
| HTTP `400` (validação DTO sem `code`) | Dados inválidos no formulário. Verifique os campos preenchidos e tente novamente. |
| HTTP `429` (Rate Limit) | Muitas tentativas de acesso. Aguarde um instante e tente novamente. |
| Fallback (rede / `500`) | Não foi possível comunicar com o servidor. Verifique sua conexão e tente novamente. |

---

## 7. Estratégia de Testes e Critérios de Aceite da Etapa 1

### 7.1 Camada 1 — Contratos e Tipagem Estática
- `npm run generate:api-types`: gera `src/types/api.d.ts` a partir do schema OpenAPI do backend (`backend` expõe `/api/docs-json`). Também adicionaremos um script no `backend` (ou comando de geração offline) para atualizar o contrato sempre que necessário, versionando `src/types/api.d.ts` no Git.
- `npm run typecheck` (`tsc --noEmit`): 0 erros obrigatórios.

### 7.2 Camada 2 — Testes Unitários e Componentes (`Vitest` + `Testing Library`)
- **`formatters.spec.ts` & `sorting.spec.ts`:** Paridade exata de `formatCurrency()`, `formatNumber()`, `formatDate()`, `getDueStatus()` (`Vencida`, `Vence hoje`, `Em dia`, `Sem data`) e ordenação `pt-BR` numérica/textual.
- **`api-errors.spec.ts`:** Cobertura de todos os códigos da tabela da Seção 6 + fallback.
- **Componentes Atomic Design:**
  - `PeriodBar.spec.tsx`: presets *"Este mês"*, *"30 dias"*, *"Tudo"* e edição manual de datas.
  - `SearchBar.spec.tsx` & `DataTable.spec.tsx`: ordenação por clique no cabeçalho (`aria-sort`), seletor mobile (`MobileSortSelect`), estado vazio padrão e estado vazio com botão *"Limpar filtros"*.
  - `ThemeToggle.spec.tsx`: alternância `Auto` → `Claro` → `Escuro`, escrita em `localStorage['fabrica-gastos-theme']` e atributo `data-theme` em `document.documentElement`.
  - `MainNav.spec.tsx`: destaque da aba ativa (`aria-current="page"`), abertura/fechamento do menu mobile (`aria-expanded`) e renderização condicional dos 3 `TabBadge`.

### 7.3 Camada 3 — Testes E2E de Paridade (`Playwright`)
Executados contra a API NestJS + banco de teste (`postgres_test`):
1. Acesso anônimo a `/dashboard` redireciona automaticamente para `/login`.
2. Login com senha incorreta exibe `"E-mail ou senha inválidos, ou usuário inativo."` sem sair de `/login`.
3. Login válido com o admin do seed redireciona para `/dashboard`, exibe nome do usuário no `AppHeader`, `"API conectada"` no `StatusPill` e permite navegar pelas 12 rotas em inglês no desktop e no menu mobile.
4. Contadores de badges em `MainNav` refletem dados reais criados na API (material abaixo do mínimo → badge em `Estoque materiais` (`/materials`); despesa em aberto → badge em `Caixa e contas` (`/cashflow`); venda em aberto → badge em `Vendas` (`/sales`)).
5. Clicar em *"Sair"* revoga a sessão no backend, limpa o cookie `factory_session` e bloqueia retorno a `/dashboard`.
6. Simulação de token inválido/expirado (`401`) redireciona para `/login?reason=expired` exibindo `"Sua sessão expirou. Entre novamente."`.
