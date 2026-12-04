# Frontend Next.js conectado à API

O frontend oficial em `frontend/` (Next.js 15, React 19, TypeScript e TanStack Query 5) consome a API NestJS por meio de uma camada BFF interna (`/api/auth/*` e `/api/backend/[...path]`). O PostgreSQL é a fonte única dos dados compartilhados; o `localStorage` legado (`fabrica-gastos-v1`) é lido somente quando o operador escolhe migrar os dados do navegador na aba **Planilha e backup**.

## Arquitetura de sessão e proxy (BFF)

- **Autenticação segura:** `POST /api/auth/login` autentica na API NestJS e grava o JWT em cookie `HttpOnly` (`factory_session`, `SameSite=Lax`, `Secure` em produção). O token nunca fica exposto ao JavaScript do navegador.
- **Proxy autenticado:** Todas as chamadas operacionais do cliente vão para `/api/backend/...`, onde o Route Handler do Next.js lê o cookie `factory_session`, injeta `Authorization: Bearer <token>` e encaminha para `BACKEND_API_URL`.
- **Proteção de rotas:** O middleware do Next.js redireciona acessos sem sessão para `/login?next=...` e trata `401` expirando o cookie automaticamente.

## Desenvolvimento local

1. Inicie o PostgreSQL e a API NestJS conforme [architecture.md](./architecture.md). A API local escuta em `http://localhost:3001/api/v1`.
2. Instale as dependências e suba o frontend em `http://localhost:3000`:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Opcionalmente, defina `BACKEND_API_URL` em `frontend/.env.local` (padrão: `http://localhost:3001/api/v1`).
4. Abra `http://localhost:3000` e entre com o usuário criado pelo seed.

## Docker e Produção

O `docker-compose.yml` (desenvolvimento) e o `docker-compose.prod.yml` (produção) incluem o serviço `frontend` construído a partir de `frontend/Dockerfile` (Node 22 Alpine, build Next.js `standalone` na porta `3000`):

- O container `frontend` aguarda o healthcheck da `api` e conversa com o backend pela rede interna usando `BACKEND_API_URL=http://api:3001/api/v1`.
- Em produção, exponha apenas o serviço `frontend` atrás do proxy reverso HTTPS (Nginx/Caddy/Traefik), mantendo `API_BIND_IP=127.0.0.1` e `FRONTEND_BIND_IP=127.0.0.1` quando o proxy estiver no mesmo host.

## Dados legados e migração

Na aba **Planilha e backup** (`/backups`):

- **Exportação:** Baixa planilha operacional em CSV (`gastos-fabrica-YYYY-MM-DD.csv`) ou snapshot completo em JSON (`backup-fabrica-YYYY-MM-DD.json`).
- **Importação validada:** Aceita tanto o formato v2 quanto o `banco-fabrica.json` legado (até 25 MB), valida referências de material, saldo não-negativo e descontos com prévia antes da confirmação.
- **Migração do navegador:** O botão **Migrar dados deste navegador** lê `localStorage['fabrica-gastos-v1']`, valida o conteúdo e importa na API.
- **Limpeza operacional:** O botão **Apagar todos os dados** exige dupla confirmação (`RESET_ALL_DATA`) e limpa as 9 tabelas operacionais preservando usuários e a sessão autenticada.
