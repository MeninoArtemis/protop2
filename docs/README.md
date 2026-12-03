# Documentação & Etapas de Implementação — Backend MVP

Este diretório centraliza a especificação arquitetural e os planos detalhados de execução do backend monolítico em **NestJS + TypeScript + Prisma + PostgreSQL (Docker)**.

## Ordem de Leitura e Execução

1. **[00-backend-architecture-spec.md](./00-backend-architecture-spec.md)**  
   Especificação completa do sistema: decisões arquiteturais, schema Prisma original (11 tabelas em inglês) mais a tabela de auditoria, regras transacionais de estoque, sessão rígida de 1 hora, contratos REST (`/api/v1`) e padronização de erros.
2. **[stage-1-foundation-and-auth.md](./stage-1-foundation-and-auth.md)**  
   **Etapa 1 — Infraestrutura, Banco de Dados, Segurança & Sessão de 1h:** `docker-compose.yml`, setup do NestJS em `backend/`, `schema.prisma` completo + migration + seed do admin, utilitários/filtros globais, Swagger (`/api/docs`), `HealthModule`, `UsersModule`, `AuthModule` (`JwtAuthGuard` global com expiração de 1h em `user_sessions`) e testes E2E.
3. **[stage-2-materials-and-inventory.md](./stage-2-materials-and-inventory.md)**  
   **Etapa 2 — Ciclo de Matéria-Prima & Estoque Transacional:** `InventoryLedgerService` (`SELECT ... FOR UPDATE`, cálculo de saldo e custo médio ponderado), `MaterialsModule`, `MaterialEntriesModule`, `MaterialConsumptionsModule`, `MaterialLossesModule` e testes de integridade/concorrência.
4. **[stage-3-products-production-and-sales.md](./stage-3-products-production-and-sales.md)**  
   **Etapa 3 — Catálogo de Produtos, Produção & Vendas:** `ProductsModule` (unicidade case-insensitive e cascata de renomeação), `ProductionsModule` (`finished-stock` e `unit-costs`), `SalesModule` (descontos e `toggle-paid`) e testes E2E.
5. **[stage-4-finance-dashboard-backups-and-docs.md](./stage-4-finance-dashboard-backups-and-docs.md)**  
   **Etapa 4 — Financeiro, Contas a Pagar, Dashboard, Backups & Docs Finais:** `ExpensesModule`, `PartnerCreditsModule`, `PayablesModule`, `LookupsModule`, `DashboardModule` (`summary`), `BackupsModule` (`export-json`, `import-json` v2 + legado `banco-fabrica.json`, `export-csv`, `reset`) e guias finais em `docs/backend/` para integração futura com **Next.js + Tailwind**.

## Integração atual do protótipo

O frontend estático na raiz foi conectado à API. Veja o [guia de integração do frontend](./backend/frontend-integration.md) para iniciar localmente, configurar a URL da API em produção e migrar dados legados.
