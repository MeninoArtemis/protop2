# Guia de Publicação em Produção — Factory Management API

Este guia descreve o passo a passo para validar e publicar o backend em produção utilizando [docker-compose.prod.yml](../../docker-compose.prod.yml) e [backend/Dockerfile](../../backend/Dockerfile).

---

## 1. Pré-requisitos no Servidor

- Docker Engine + Docker Compose v2
- Domínio apontado para o servidor + Proxy Reverso com HTTPS (Nginx, Caddy ou Cloudflare)
- *(Opcional para validação local)* Node.js 22+ e npm

---

## 2. Configurar Variáveis de Ambiente

Crie o arquivo `backend/.env` a partir de `backend/.env.production.example`:

```bash
cp backend/.env.production.example backend/.env
```

Preencha **obrigatoriamente** com valores reais de produção:

- `NODE_ENV=production`
- `JWT_SECRET`: chave aleatória forte com no mínimo 32 caracteres (ex.: `openssl rand -hex 32`). A API **não inicia** em produção se `JWT_SECRET` estiver ausente, curto ou com valor padrão.
- `CORS_ORIGIN`: URL HTTPS do frontend (ex.: `https://fabrica.seudominio.com`). Aceita múltiplas origens separadas por vírgula.
- `TRUST_PROXY_HOPS=1`: número de proxies confiáveis à frente da API. O padrão assume um proxy reverso que encaminha `X-Forwarded-For` corretamente.
- `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD`: dados do administrador inicial.
- `SWAGGER_ENABLED=false`: mantém `/api/docs` desabilitado em produção.

Também exporte (ou coloque em um `.env` na raiz para o Compose) as credenciais do PostgreSQL de produção:

```bash
export POSTGRES_USER=factory
export POSTGRES_PASSWORD="<senha-forte-do-banco>"
export POSTGRES_DB=factory_mvp
```

---

## 3. Validação Pré-Deploy (Build e Testes E2E)

Em um ambiente com Node.js e Docker:

```bash
# Subir banco de testes isolado
docker compose up -d postgres_test

# Validar compilação TypeScript e testes E2E
cd backend
npm ci
npm run build
npm run test:e2e
```

---

## 4. Subir os Containers de Produção

Na raiz do repositório:

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

O container `factory_mvp_api_prod` executará `npx prisma migrate deploy` automaticamente antes de iniciar o servidor na porta `127.0.0.1:3001`.

### Criar o Usuário Administrador Inicial (apenas no 1º deploy)

```bash
docker compose -f docker-compose.prod.yml exec api npm run prisma:seed
```

---

## 5. Verificar Saúde da API

```bash
curl -f http://127.0.0.1:3001/api/v1/health
```

Resposta esperada (`200 OK`):
```json
{ "status": "ok", "timestamp": "..." }
```

---

## 6. Proxy Reverso (HTTPS) e Rate Limiting

Por padrão, [docker-compose.prod.yml](../../docker-compose.prod.yml) expõe a API apenas em `127.0.0.1:3001`. Configure seu proxy reverso (Nginx/Caddy) para:

1. Terminar TLS/HTTPS e encaminhar para `http://127.0.0.1:3001`.
2. Encaminhar o IP real do cliente em `X-Forwarded-For` e substituir esse cabeçalho no proxy; o compose presume um salto de proxy confiável.

A API também limita `POST /api/v1/auth/login` a 5 tentativas por IP a cada minuto em produção. Esse limite é mantido na memória do processo; use uma única instância da API ou mova o limite para um proxy/armazenamento compartilhado antes de escalar horizontalmente.

---

## 7. Migração de Dados Legados (Opcional)

Se houver dados exportados do protótipo estático (`banco-fabrica.json`), autentique-se via `POST /api/v1/auth/login` e importe usando `POST /api/v1/backups/import-json`, conforme [legacy-migration.md](./legacy-migration.md).

---

## 8. Backup Automático do PostgreSQL

Configure um cron job no servidor para dump diário:

```bash
docker compose -f docker-compose.prod.yml exec -T postgres pg_dump -U factory factory_mvp | gzip > /backups/factory_mvp_$(date +%F).sql.gz
```
