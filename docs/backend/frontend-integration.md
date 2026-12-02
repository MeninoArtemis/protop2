# Frontend conectado à API

O protótipo estático da raiz agora usa a API NestJS para login, sessão e dados operacionais. O PostgreSQL é a fonte dos dados compartilhados; o `localStorage` antigo é lido somente quando o usuário escolhe migrar os dados deste navegador.

## Desenvolvimento local

1. Inicie o PostgreSQL e a API conforme [architecture.md](./architecture.md). A API local usa `http://localhost:3001/api/v1`.
2. Na raiz do repositório, sirva os arquivos estáticos em `http://localhost:3000`, por exemplo:

   ```bash
   python -m http.server 3000
   ```

3. Abra `http://localhost:3000` e entre com o usuário criado pelo seed.

O navegador guarda o token em `sessionStorage`. A sessão é validada pela API e termina quando expira ou quando o usuário sai. As gravações de cada tela são enviadas aos endpoints CRUD protegidos por bearer token.

## Produção

O frontend estático pode ser servido por Nginx, Caddy ou hospedagem de arquivos estáticos. Se o proxy encaminhar `/api/v1` para a API no mesmo domínio, deixe o conteúdo de `meta[name="factory-api-base"]` vazio. Se frontend e API usarem domínios diferentes, defina o conteúdo dessa tag em `index.html` para a URL pública da API, por exemplo `https://api.seudominio.com/api/v1`, e configure `CORS_ORIGIN` com a origem HTTPS exata do frontend.

## Dados legados

Na aba **Planilha e backup**, selecione um JSON para importá-lo ao servidor ou use **Migrar dados deste navegador** para enviar o antigo `fabrica-gastos-v1`. A importação substitui os dados operacionais do servidor, pede confirmação e preserva usuários e sessões. Exporte um backup do servidor antes da migração.
