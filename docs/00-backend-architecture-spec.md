# Especificação de Design — Backend MVP (Gestão de Fábrica)

**Data:** 2026-12-01  
**Escopo:** Mapeamento, Arquitetura e Divisão em Etapas do Backend MVP  
**Stack Alvo:** Node.js + NestJS (TypeScript), Prisma ORM, PostgreSQL 16 (Docker), Swagger/OpenAPI  
**Frontend Futuro:** Next.js (TypeScript) + Tailwind CSS *(fora do escopo de código atual; arquivos do protótipo estático permanecem intocados até a execução dos planos)*

---

## 1. Objetivo e Diretrizes Gerais

Construir um backend **monolítico modular** em **NestJS + TypeScript** para substituir a persistência local (`localStorage` / arquivo JSON) do protótipo atual por uma API REST segura, transacional e documentada, pronta para ser consumida futuramente pelo frontend em Next.js.

### Decisões de Projeto Consolidadas
1. **Modelo de Operação (Single-Tenant):** Uma única fábrica compartilhada entre os sócios/equipe autenticados. Não há auto-cadastro público (`sign-up` aberto); o primeiro usuário é criado via *seed* e novos usuários só podem ser criados por um usuário já autenticado.
2. **Naming 100% em Inglês:** Todo o código-fonte, módulos, rotas da API, DTOs, tabelas, colunas e enums seguem nomenclatura padronizada em inglês (`camelCase` no TypeScript/JSON, `snake_case` mapeado via `@map`/`@@map` no PostgreSQL).
3. **Autenticação e Sessão Estrita de 1 Hora:** Login via e-mail e senha emitindo token JWT `Bearer` vinculado a uma sessão persistida no banco (`user_sessions`) com expiração rígida de **1 hora (`3600s`)**, sem *refresh* silencioso automático. Após 1 hora (ou em logout / desativação de usuário), qualquer requisição retorna `401 Unauthorized`, exigindo novo login.
4. **Integridade Matemática e Concorrência (*Ledger-first*):** Valores financeiros e quantidades utilizam `Decimal` no PostgreSQL (nunca `Float`). O saldo de matéria-prima é derivado transacionalmente (`entries - consumptions - losses`) com *row-level lock* (`SELECT ... FOR UPDATE`) sobre o material para impedir estoque negativo mesmo em requisições simultâneas.
5. **Preservação Temporária do Protótipo:** Nenhum arquivo HTML/CSS/JS ou `banco-fabrica.json` do protótipo atual será alterado ou removido durante a fase de especificação e elaboração dos planos; o backend viverá isolado em `backend/` com `docker-compose.yml` na raiz.

---

## 2. Arquitetura e Estrutura de Diretórios

```text
protop2/
├── docker-compose.yml                # PostgreSQL 16 + container da API NestJS
├── docs/
│   ├── README.md                     # Índice geral da documentação e etapas
│   ├── 00-backend-architecture-spec.md
│   ├── stage-1-foundation-and-auth.md
│   ├── stage-2-materials-and-inventory.md
│   ├── stage-3-products-production-and-sales.md
│   ├── stage-4-finance-dashboard-backups-and-docs.md
│   └── backend/                      # Documentação técnica final p/ futuro Next.js
│       ├── architecture.md
│       ├── authentication.md
│       ├── api-reference.md
│       └── legacy-migration.md
└── backend/                          # Monolito Modular NestJS (TypeScript)
    ├── Dockerfile
    ├── .env.example
    ├── package.json
    ├── prisma/
    │   ├── schema.prisma
    │   ├── migrations/
    │   └── seed.ts                   # Cria usuário inicial configurável por env
    ├── src/
    │   ├── main.ts                   # Bootstrap, ValidationPipe, CORS, Swagger (/api/docs)
    │   ├── app.module.ts
    │   ├── config/                   # Validação de variáveis de ambiente
    │   ├── prisma/                   # PrismaModule e PrismaService globais
    │   ├── common/
    │   │   ├── decorators/           # @Public(), @CurrentUser()
    │   │   ├── guards/               # JwtAuthGuard global (APP_GUARD)
    │   │   ├── filters/              # AllExceptionsFilter / PrismaExceptionFilter
    │   │   └── utils/                # Helpers de Decimal, datas YYYY-MM-DD e paginação/período
    │   └── modules/
    │       ├── health/               # Healthcheck público (API + DB)
    │       ├── auth/                 # Login, Logout, Me e validação de sessão de 1h
    │       ├── users/                # Gestão de contas da equipe
    │       ├── materials/            # Cadastro de insumos + saldo/custo médio calculados
    │       ├── inventory-ledger/     # Serviço interno transacional de lock, saldo e custo médio
    │       ├── material-entries/     # Compras/entradas de matéria-prima
    │       ├── material-consumptions/# Saídas de insumo para produção
    │       ├── material-losses/      # Aparas reaproveitáveis e perdas definitivas
    │       ├── products/             # Catálogo opcional de produtos acabados
    │       ├── productions/          # Lotes produzidos, saldo acabado e custo/unidade
    │       ├── sales/                # Vendas e contas a receber
    │       ├── expenses/             # Gastos operacionais e investimentos
    │       ├── partner-credits/      # Aportes/créditos de sócios
    │       ├── payables/             # Visão unificada de contas a pagar em aberto
    │       ├── lookups/              # Autocompletes (setores/áreas, clientes, sócios)
    │       ├── dashboard/            # KPIs consolidados, alertas e rankings por período
    │       └── backups/              # Export/Import JSON (novo + legado), Export CSV e Reset
    └── test/                         # Testes E2E por módulo com banco de teste isolado
```

---

## 3. Segurança, Autenticação e Sessão de 1 Hora

### 3.1 Regras de Segurança
- **Senhas:** Hash com `bcrypt` (`saltRounds = 12`). Nunca retornadas em nenhum DTO/serialização.
- **Seed Inicial:** `prisma db seed` lê `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL` e `INITIAL_ADMIN_PASSWORD` do `.env` e faz *upsert* idempotente do primeiro usuário ativo.
- **Proteção Global por Padrão:** `JwtAuthGuard` é registrado via `APP_GUARD` no `AppModule`. Nenhuma rota de negócio depende de lembrar de adicionar `@UseGuards(...)` manualmente. Apenas `GET /api/v1/health` e `POST /api/v1/auth/login` recebem `@Public()`.

### 3.2 Ciclo de Vida da Sessão (1 Hora)
1. **`POST /api/v1/auth/login`:**
   - Recebe `{ email, password }`.
   - Busca usuário por `email` (case-insensitive / normalizado em `lowercase`). Se inexistente, `isActive === false` ou senha inválida, retorna `401 INVALID_CREDENTIALS`.
   - Cria linha em `user_sessions` com `expiresAt = new Date(Date.now() + 60 * 60 * 1000)` (exatamente 1 hora).
   - Assina JWT (`HS256` via `JWT_SECRET`) com `expiresIn: '1h'` e payload `{ sub: user.id, sid: session.id, email: user.email }`.
   - Retorna `{ accessToken, expiresAt, user: { id, name, email } }`.
2. **Validação em Cada Ação (`JwtAuthGuard`):**
   - Extrai `Bearer <token>` do header `Authorization`.
   - Verifica assinatura e `exp` do JWT.
   - Consulta `user_sessions` (`id = payload.sid`) com `include: { user: true }`.
   - Rejeita com `401 SESSION_EXPIRED` ou `401 UNAUTHORIZED` se:
     - Sessão não existir;
     - `session.revokedAt !== null`;
     - `session.expiresAt <= now()`;
     - `session.user.isActive === false`.
   - Injeta `{ userId, sessionId, email, name }` em `request.user`.
3. **Encerramento e Revogação:**
   - `POST /api/v1/auth/logout`: preenche `revokedAt = now()` na sessão atual (`sid`).
   - `PATCH /api/v1/users/:id` com `isActive: false` (ou troca de senha): revoga imediatamente todas as sessões abertas daquele `userId` (`updateMany` onde `revokedAt IS NULL`).

---

## 4. Modelagem do Banco de Dados (`prisma/schema.prisma`)

Mapeamento completo entre o protótipo atual e o novo banco relacional em inglês:

| Protótipo (`state.js`) | Model Prisma | Tabela PostgreSQL |
| :--- | :--- | :--- |
| *(novo)* | `User` | `users` |
| *(novo)* | `UserSession` | `user_sessions` |
| `S.materials` | `Material` | `materials` |
| `S.entries` | `MaterialEntry` | `material_entries` |
| `S.consumptions` | `MaterialConsumption` | `material_consumptions` |
| `S.losses` | `MaterialLoss` | `material_losses` |
| `S.products` | `Product` | `products` |
| `S.productions` | `Production` | `productions` |
| `S.sales` | `Sale` | `sales` |
| `S.expenses` | `Expense` | `expenses` |
| `S.partnerCredits` | `PartnerCredit` | `partner_credits` |

### Definição Estrutural do Schema

```prisma
enum LossKind {
  RECYCLABLE // Apara reaproveitável (reprocessamento)
  DEFINITIVE // Perda definitiva
}

enum ExpenseKind {
  OPERATIONAL // Gasto operacional
  INVESTMENT  // Investimento
}

model User {
  id           String        @id @default(uuid()) @db.Uuid
  name         String
  email        String        @unique
  passwordHash String        @map("password_hash")
  isActive     Boolean       @default(true) @map("is_active")
  createdAt    DateTime      @default(now()) @map("created_at")
  updatedAt    DateTime      @updatedAt @map("updated_at")

  sessions     UserSession[]
  entries      MaterialEntry[]
  consumptions MaterialConsumption[]
  losses       MaterialLoss[]
  productions  Production[]
  sales        Sale[]
  expenses     Expense[]
  credits      PartnerCredit[]

  @@map("users")
}

model UserSession {
  id        String    @id @default(uuid()) @db.Uuid
  userId    String    @map("user_id") @db.Uuid
  expiresAt DateTime  @map("expires_at")
  revokedAt DateTime? @map("revoked_at")
  createdAt DateTime  @default(now()) @map("created_at")

  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId, expiresAt])
  @@map("user_sessions")
}

model Material {
  id           String                @id @default(uuid()) @db.Uuid
  name         String
  category     String?
  unit         String                @default("kg")
  minStock     Decimal               @default(0) @map("min_stock") @db.Decimal(12, 3)
  supplier     String?
  createdAt    DateTime              @default(now()) @map("created_at")
  updatedAt    DateTime              @updatedAt @map("updated_at")

  entries      MaterialEntry[]
  consumptions MaterialConsumption[]
  losses       MaterialLoss[]

  @@index([name])
  @@map("materials")
}

model MaterialEntry {
  id          String    @id @default(uuid()) @db.Uuid
  date        DateTime  @db.Date
  materialId  String    @map("material_id") @db.Uuid
  quantity    Decimal   @db.Decimal(12, 3)
  unitCost    Decimal   @map("unit_cost") @db.Decimal(12, 4)
  extraCost   Decimal   @default(0) @map("extra_cost") @db.Decimal(12, 2)
  supplier    String?
  isPaid      Boolean   @default(true) @map("is_paid")
  dueDate     DateTime? @map("due_date") @db.Date
  createdById String?   @map("created_by_id") @db.Uuid
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  material    Material  @relation(fields: [materialId], references: [id], onDelete: Restrict)
  createdBy   User?     @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([materialId, date])
  @@index([isPaid, dueDate])
  @@map("material_entries")
}

model MaterialConsumption {
  id          String   @id @default(uuid()) @db.Uuid
  date        DateTime @db.Date
  materialId  String   @map("material_id") @db.Uuid
  quantity    Decimal  @db.Decimal(12, 3)
  area        String   @default("Production")
  totalCost   Decimal  @map("total_cost") @db.Decimal(12, 2)
  createdById String?  @map("created_by_id") @db.Uuid
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  material    Material @relation(fields: [materialId], references: [id], onDelete: Restrict)
  createdBy   User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([materialId, date])
  @@index([date, area])
  @@map("material_consumptions")
}

model MaterialLoss {
  id          String   @id @default(uuid()) @db.Uuid
  date        DateTime @db.Date
  materialId  String   @map("material_id") @db.Uuid
  quantity    Decimal  @db.Decimal(12, 3)
  area        String   @default("Production")
  kind        LossKind @default(RECYCLABLE)
  reason      String
  totalCost   Decimal  @map("total_cost") @db.Decimal(12, 2)
  createdById String?  @map("created_by_id") @db.Uuid
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  material    Material @relation(fields: [materialId], references: [id], onDelete: Restrict)
  createdBy   User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([materialId, date])
  @@index([date, kind])
  @@map("material_losses")
}

model Product {
  id          String       @id @default(uuid()) @db.Uuid
  name        String       @unique
  unit        String       @default("pct")
  defaultGoal Decimal?     @map("default_goal") @db.Decimal(12, 3)
  createdAt   DateTime     @default(now()) @map("created_at")
  updatedAt   DateTime     @updatedAt @map("updated_at")

  productions Production[]
  sales       Sale[]

  @@map("products")
}

model Production {
  id          String   @id @default(uuid()) @db.Uuid
  date        DateTime @db.Date
  line        String
  productId   String?  @map("product_id") @db.Uuid
  productName String   @map("product_name")
  unit        String   @default("pct")
  area        String
  quantity    Decimal  @db.Decimal(12, 3)
  goal        Decimal? @db.Decimal(12, 3)
  notes       String?
  createdById String?  @map("created_by_id") @db.Uuid
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  product     Product? @relation(fields: [productId], references: [id], onDelete: SetNull)
  createdBy   User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([date, line])
  @@index([productName])
  @@map("productions")
}

model Sale {
  id          String    @id @default(uuid()) @db.Uuid
  date        DateTime  @db.Date
  productId   String?   @map("product_id") @db.Uuid
  productName String    @map("product_name")
  unit        String    @default("pct")
  quantity    Decimal   @db.Decimal(12, 3)
  unitPrice   Decimal   @map("unit_price") @db.Decimal(12, 4)
  discount    Decimal   @default(0) @db.Decimal(12, 2)
  customer    String?
  isPaid      Boolean   @default(true) @map("is_paid")
  dueDate     DateTime? @map("due_date") @db.Date
  notes       String?
  createdById String?   @map("created_by_id") @db.Uuid
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  product     Product?  @relation(fields: [productId], references: [id], onDelete: SetNull)
  createdBy   User?     @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([date])
  @@index([isPaid, dueDate])
  @@index([productName])
  @@map("sales")
}

model Expense {
  id          String      @id @default(uuid()) @db.Uuid
  date        DateTime    @db.Date
  kind        ExpenseKind @default(OPERATIONAL)
  category    String
  description String
  amount      Decimal     @db.Decimal(12, 2)
  isPaid      Boolean     @default(true) @map("is_paid")
  dueDate     DateTime?   @map("due_date") @db.Date
  createdById String?     @map("created_by_id") @db.Uuid
  createdAt   DateTime    @default(now()) @map("created_at")
  updatedAt   DateTime    @updatedAt @map("updated_at")

  createdBy   User?       @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([date, kind])
  @@index([isPaid, dueDate])
  @@map("expenses")
}

model PartnerCredit {
  id          String   @id @default(uuid()) @db.Uuid
  date        DateTime @db.Date
  partnerName String   @map("partner_name")
  description String
  amount      Decimal  @db.Decimal(12, 2)
  createdById String?  @map("created_by_id") @db.Uuid
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  createdBy   User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@index([date])
  @@map("partner_credits")
}
```

---

## 5. Módulos, Contratos REST (`/api/v1`) e Regras de Negócio

### 5.1 Regras Transacionais Centrais (`InventoryLedgerService`)
- **Lock Pessimista por Material:** Sempre que uma compra (`MaterialEntry`), consumo (`MaterialConsumption`) ou perda (`MaterialLoss`) é criada, editada ou removida, o serviço abre `prisma.$transaction` e executa `SELECT id FROM materials WHERE id = $1::uuid FOR UPDATE` nos materiais envolvidos (em caso de troca de `materialId` na edição, faz lock ordenado por UUID nos dois materiais para evitar *deadlock*).
- **Fórmulas do Material:**
  - `boughtQty = SUM(entries.quantity)`
  - `boughtCost = SUM(entries.quantity * entries.unitCost + entries.extraCost)`
  - `usedQty = SUM(consumptions.quantity)`
  - `lostQty = SUM(losses.quantity)`
  - `stock = boughtQty - usedQty - lostQty`
  - `averageCost = boughtQty > 0 ? boughtCost / boughtQty : 0`
  - `stockValue = stock * averageCost`
- **Validações Obrigatórias:**
  - Criar/Editar consumo ou perda: `quantity <= availableStock` (se exceder, retorna `422 INSUFFICIENT_MATERIAL_STOCK`).
  - Editar/Excluir entrada de compra: após aplicar a mutação dentro da transação, se `stock < 0`, faz *rollback* e retorna `422 NEGATIVE_STOCK_NOT_ALLOWED`.
  - Excluir material: se houver registros em `entries`, `consumptions` ou `losses`, retorna `409 MATERIAL_HAS_MOVEMENTS`.
  - Cálculo de `totalCost` em consumo e perda: na criação, grava `round(quantity * averageCost, 2)`. Na edição, mantém o `totalCost` anterior se `materialId` e `quantity` permanecerem iguais; caso contrário recalcula com o `averageCost` atual.

### 5.2 Regras de Catálogo, Produção, Vendas e Financeiro
- **Produtos (`ProductsModule`):**
  - Nome único case-insensitive (checado antes de salvar).
  - Ao criar/editar `Production` ou `Sale`, se `productId` não for enviado mas `productName` coincidir (case-insensitive) com um `Product` cadastrado, vincula automaticamente `productId`.
  - Ao renomear um `Product` (`PATCH /products/:id`), atualiza em cascata `productName` nas tabelas `productions` e `sales` vinculadas dentro da mesma transação.
  - Excluir `Product` mantém `productions` e `sales` intactos (`productId` vira `null`, `productName` permanece).
- **Produção (`ProductionsModule`):**
  - `GET /productions/finished-stock`: cruza `products`, `productions` e `sales` agrupados por nome normalizado do produto, retornando `{ productName, unit, producedQty, soldQty, stockQty, status: 'AVAILABLE' | 'ZERO' | 'OVER_SOLD' }`.
  - `GET /productions/unit-costs?from=&to=`: agrupa produção por `area` no período e cruza com `SUM(consumptions.totalCost)` da mesma `area` (case-insensitive), calculando `unitCost = totalMaterialCost / totalProducedQty` quando o setor opera em unidade única.
- **Vendas (`SalesModule`):**
  - `quantity > 0`, `unitPrice >= 0`, `discount >= 0` e `discount <= quantity * unitPrice` (se `discount` exceder o bruto, retorna `422 DISCOUNT_EXCEEDS_GROSS_TOTAL`).
  - `totalAmount = quantity * unitPrice - discount`.
  - Se `isPaid === true`, força `dueDate = null`.
- **Contas a Pagar (`PayablesModule`):**
  - `GET /payables`: une `material_entries` (`isPaid = false`) e `expenses` (`isPaid = false`), retornando itens normalizados `{ sourceType: 'MATERIAL_ENTRY' | 'EXPENSE', sourceId, dueDate, description, amount, dueStatus: 'OVERDUE' | 'DUE_TODAY' | 'ON_TIME' | 'NO_DUE_DATE' }`.
- **Dashboard (`DashboardModule`):**
  - `GET /dashboard/summary?from=&to=`: retorna em uma única chamada todos os KPIs do período (`revenue`, `factorySpend`, `operationalResult`, `profitMarginPct`, `partnerCreditsPeriod`, `netCashWithPartnerAndInvestments`, `receivablesTotal`, `materialConsumptionCost`, `materialLossCost`, `recyclableLossCost`, `definitiveLossCost`, `operationalExpenses`, `investments`, `materialPurchasesSpend`, `inventoryCostValue`, `payablesTotal`), lista `lowStockAlerts` e os 7 rankings (`productionByLine`, `productionByProduct`, `salesByProduct`, `salesByCustomer`, `lossesByReason`, `consumptionByArea`, `productionByArea`).
- **Backups e Migração (`BackupsModule`):**
  - `GET /backups/export-json`: exporta snapshot completo em inglês (versão `2.0`).
  - `POST /backups/import-json`: detecta automaticamente tanto o schema `2.0` (inglês) quanto o formato legado `1.0` do protótipo (`materials[].cat/min`, `entries[].mid/qty/unit/extra/paid/due`, `partnerCredits[].val`, etc.), substituindo os dados operacionais dentro de uma única transação sem apagar `users`/`user_sessions`.
  - `GET /backups/export-csv`: gera planilha `.csv` com BOM UTF-8 (`;`) compatível com Excel em PT-BR/EN.
  - `POST /backups/reset`: exige `{ confirm: "RESET_ALL_DATA" }` no body e limpa apenas as 9 tabelas operacionais em transação, preservando `users` e `user_sessions`.

### 5.3 Resumo de Rotas REST (`/api/v1`)

| Módulo | Endpoints |
| :--- | :--- |
| **Health** | `GET /health` *(público)* |
| **Auth** | `POST /auth/login` *(público)*, `POST /auth/logout`, `GET /auth/me` |
| **Users** | `GET /users`, `POST /users`, `PATCH /users/:id` |
| **Materials** | `GET /materials`, `POST /materials`, `PATCH /materials/:id`, `DELETE /materials/:id` |
| **Material Entries** | `GET /material-entries`, `POST /material-entries`, `PATCH /material-entries/:id`, `PATCH /material-entries/:id/toggle-paid`, `DELETE /material-entries/:id` |
| **Consumptions** | `GET /material-consumptions`, `POST /material-consumptions`, `PATCH /material-consumptions/:id`, `DELETE /material-consumptions/:id` |
| **Losses** | `GET /material-losses`, `POST /material-losses`, `PATCH /material-losses/:id`, `DELETE /material-losses/:id` |
| **Products** | `GET /products`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id` |
| **Productions** | `GET /productions`, `GET /productions/finished-stock`, `GET /productions/unit-costs`, `POST /productions`, `PATCH /productions/:id`, `DELETE /productions/:id` |
| **Sales** | `GET /sales`, `POST /sales`, `PATCH /sales/:id`, `PATCH /sales/:id/toggle-paid`, `DELETE /sales/:id` |
| **Expenses** | `GET /expenses`, `POST /expenses`, `PATCH /expenses/:id`, `PATCH /expenses/:id/toggle-paid`, `DELETE /expenses/:id` |
| **Partner Credits** | `GET /partner-credits`, `POST /partner-credits`, `PATCH /partner-credits/:id`, `DELETE /partner-credits/:id` |
| **Payables** | `GET /payables` |
| **Lookups** | `GET /lookups` *(retorna `areas`, `customers`, `partners`, `expenseCategories`, `productionLines`)* |
| **Dashboard** | `GET /dashboard/summary` |
| **Backups** | `GET /backups/export-json`, `POST /backups/import-json`, `GET /backups/export-csv`, `POST /backups/reset` |

---

## 6. Padronização de Erros, Testes e Documentação

### 6.1 Formato Padrão de Erro JSON
Qualquer erro HTTP retorna envelope previsível para consumo futuro pelo Next.js:
```json
{
  "statusCode": 422,
  "code": "INSUFFICIENT_MATERIAL_STOCK",
  "message": "Insufficient stock for material 'PEBD Reciclado' (available: 120.500 kg).",
  "timestamp": "2026-12-01T21:00:00.000Z",
  "path": "/api/v1/material-consumptions"
}
```

### 6.2 Estratégia de Testes
- **Unit Tests (`*.spec.ts`):** Regras puras de cálculo (custo médio, validações de desconto, expiração de 1h, conversor de importação legada).
- **Integration / E2E Tests (`*.e2e-spec.ts`):** Executados com Supertest contra PostgreSQL (banco de teste no Docker), cobrindo obrigatoriamente:
  1. Bloqueio `401` sem token, com token adulterado, após `logout`, com usuário inativado e com sessão expirada (> 1h).
  2. Travas de estoque negativo em compras, consumos e perdas (criação, edição e exclusão).
  3. Cascata de renomeação de produtos e integridade de saldo de produto acabado.
  4. Cálculos agregados do `dashboard/summary`, `payables` e importação de `banco-fabrica.json` legado.

---

## 7. Organização das Etapas de Implementação (Roadmap em 4 Stages)

Cada etapa é autocontida, verificável e entrega código funcionando com testes passando e Swagger atualizado:

### Etapa 1 (Stage 1) — Infraestrutura, Banco de Dados, Segurança & Sessão de 1h
- **Escopo:**
  - `docker-compose.yml` com PostgreSQL 16 + `Dockerfile` de desenvolvimento/produção para o NestJS.
  - Criação do projeto NestJS em `backend/`, configuração global (`ValidationPipe`, `AllExceptionsFilter`, CORS, Swagger em `/api/docs` com `BearerAuth`).
  - `prisma/schema.prisma` completo (11 tabelas), primeira migration SQL e `seed.ts` do usuário inicial.
  - `HealthModule`, `UsersModule` e `AuthModule` (`login`, `logout`, `me`, `JwtAuthGuard` global verificando expiração rígida de 1h em `user_sessions` + revogação imediata ao inativar usuário).
- **Critério de Pronto:** Containers sobem, migrations e seed rodam, Swagger abre em `/api/docs`, rotas protegidas bloqueiam sem token ou após expiração/logout, suíte E2E de Auth/Users verde.

### Etapa 2 (Stage 2) — Insumos e Estoque Transacional (Ciclo de Matéria-Prima)
- **Escopo:**
  - `InventoryLedgerService` com lock `SELECT ... FOR UPDATE` no PostgreSQL e cálculo de saldo + custo médio ponderado.
  - `MaterialsModule` (CRUD + listagem enriquecida com saldo, custo médio, valor em estoque e flag `isLowStock` + bloqueio `409` ao excluir com histórico).
  - `MaterialEntriesModule` (CRUD + `toggle-paid` + bloqueio `422` se edição/exclusão gerar saldo negativo).
  - `MaterialConsumptionsModule` e `MaterialLossesModule` (CRUD + validação de saldo disponível + congelamento de `totalCost`).
- **Critério de Pronto:** Todo o fluxo de estoque e custos testado via E2E (incluindo tentativas de deixar saldo negativo por edição/exclusão retroativa) e documentado no Swagger.

### Etapa 3 (Stage 3) — Catálogo de Produtos, Produção e Vendas
- **Escopo:**
  - `ProductsModule` (CRUD + validação de unicidade case-insensitive + atualização em cascata de `productName` ao renomear).
  - `ProductionsModule` (CRUD + filtro por período/linha + endpoints `GET /productions/finished-stock` e `GET /productions/unit-costs`).
  - `SalesModule` (CRUD + validação de desconto vs valor bruto + `toggle-paid` limpando `dueDate`).
- **Critério de Pronto:** Fluxo industrial/comercial completo, cruzamento de custo por unidade e saldo acabado validados em testes E2E.

### Etapa 4 (Stage 4) — Financeiro, Contas a Pagar, Dashboard, Backups & Docs Finais
- **Escopo:**
  - `ExpensesModule` (gastos operacionais e investimentos + `toggle-paid`) e `PartnerCreditsModule` (créditos de sócios).
  - `PayablesModule` (visão unificada de compras + despesas em aberto com classificação de vencimento) e `LookupsModule` (autocompletes).
  - `DashboardModule` (`GET /dashboard/summary` consolidando todos os KPIs, alertas de estoque mínimo e os 7 rankings do painel).
  - `BackupsModule` (`export-json`, `import-json` aceitando tanto v2 quanto `banco-fabrica.json` legado do protótipo, `export-csv` e `reset` protegido).
  - Escrita da documentação final em `docs/backend/` (`architecture.md`, `authentication.md`, `api-reference.md`, `legacy-migration.md`) pronta para guiar o futuro frontend em Next.js.
- **Critério de Pronto:** 100% das funcionalidades do MVP cobertas na API, importação de JSON legado testada ponta a ponta, suíte E2E completa passando e documentação técnica finalizada.
