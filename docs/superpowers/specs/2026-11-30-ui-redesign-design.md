# Especificação de Design — Redesign UI e Melhorias Semânticas

**Data:** 2026-11-30  
**Projeto:** Controle de Gastos e Materiais — Fábrica (`index.html`, `style.css`, `app.js`)  
**Abordagem:** Refatoração modular nos 3 arquivos estáticos atuais, mantendo compatibilidade 100% offline via `file://` e ícones Material Design Icons (MDI) embutidos como SVG inline.

---

## 1. Objetivo

Refinar o sistema visual, a acessibilidade, a semântica HTML e a experiência de busca do aplicativo sem alterar nenhuma regra de negócio, modelo de dados em `localStorage` (`fabrica-gastos-v1`) ou contratos de IDs/funções existentes.

---

## 2. Alterações por Arquivo

### 2.1 `index.html`

- **Cabeçalho (`.top`):**
  - Bloco `.brand` contendo:
    - Badge visual `.brand-icon` com ícone SVG inline do MDI (`factory`, `viewBox="0 0 24 24"`, `aria-hidden="true"`).
    - Bloco textual com `<h1>Controle de Gastos e Materiais</h1>` e subtítulo descritivo (`<p class="brand-sub">Gestão de insumos, consumo, perdas e despesas</p>`).
  - Bloco `.top-actions` contendo:
    - Pílula discreta `.status-pill` com indicador visual ativo (`.status-dot`, `aria-hidden="true"`) e `<small id="cs" aria-live="polite"></small>`.
    - Botões existentes `Dados exemplo` (`onclick="loadDemo()"`) e `Limpar dados` (`onclick="clearAll()"`).
- **Contratos preservados:** `#cs`, `#nav`, `#view`, `loadDemo()`, `clearAll()`.

### 2.2 `style.css`

- **Sistema de Design e Modo Escuro:**
  - `color-scheme: light dark` em `:root`.
  - Tokens de superfície: `--bg`, `--surface`, `--card`.
  - Tokens de texto e bordas: `--tx`, `--mu`, `--bd`, `--bd-strong`.
  - Token de destaque em verde-petróleo: `--ac`, `--ac-hover`, `--acx`, `--ac-soft`.
  - Estados semânticos suaves: `--gn`, `--gn-soft`, `--rd`, `--rd-soft`, `--wn`, `--wn-soft`.
  - Tokens de elevação e raio: `--shadow-sm`, `--radius`, `--radius-sm`.
  - Bloco `@media (prefers-color-scheme: dark)` ajustando todos os tokens para alto contraste e conforto visual.
- **Tipografia e Alinhamento Numérico:**
  - `font-variant-numeric: tabular-nums` aplicado em `.kpi b`, `td.r`, `th.r`, `.prev`, `.br b` e `.alert-tag`.
- **Navegação em Abas (`nav`):**
  - Container segmentado com fundo `--surface`, borda `1px solid var(--bd)`, padding interno reduzido e rolagem horizontal limpa (`overflow-x: auto`, scrollbar discreta).
  - Botões com transição suave de cor/fundo; estado ativo (`nav button.on`) elevado com fundo `--card`, texto em destaque (`--ac`) e sombra discreta (`--shadow-sm`).
- **Painel de KPIs (`.kpi-grid`):**
  - Desktop (`> 860px`): grid de 4 colunas (`repeat(4, minmax(0, 1fr))`), com `.kpi.kpi-main` (`Gasto da fábrica (período)`) ocupando `grid-column: span 2` na primeira linha (fechando 7 KPIs em 2 linhas completas: 2+1+1 e 1+1+1+1, sem espaços vazios).
  - Tablet (`<= 860px`): 2 colunas, com `.kpi.kpi-main` ocupando `grid-column: span 2`.
  - Mobile (`<= 480px`): 1 coluna (`grid-column: auto` para todos os KPIs).
- **Formulários, Botões e Acessibilidade:**
  - Altura padronizada (`38px`) entre `input`, `select`, `button.p` e `button.s`.
  - Anéis de foco acessíveis com `:focus-visible` (`outline: 2px solid var(--ac); outline-offset: 2px`).
  - `input[type="file"]` estilizado com `::file-selector-button` integrado ao design system.
  - Botões com ícones SVG alinhados via `display: inline-flex; align-items: center; gap: 6px`.
- **Tabelas e Badges:**
  - Cabeçalhos em `<thead>` com fundo `--surface`, borda inferior destacada e texto em caixa-alta sutil ou peso médio.
  - Linhas de `<tbody>` com hover suave (`--surface`) e última linha sem borda redundante.
  - Coluna de ações (`.act`) alinhada à direita.
  - Badges semânticos: `.badge` base em pílula com `.badge.pos` (`--gn` sobre `--gn-soft`), `.badge.neg` (`--rd` sobre `--rd-soft`) e `.badge.warn` (`--wn` sobre `--wn-soft`).
- **Componentes Específicos:**
  - `.status-pill` e `.status-dot` (indicador verde suave).
  - `.search-box` com ícone SVG posicionado internamente à esquerda e padding esquerdo adequado no `#q-search`.
  - `.alert-card` com borda/fundo suave de aviso (`--wn-soft` / `--wn`), cabeçalho com ícone MDI de alerta e lista flexível de `.alert-tag` individuais por material.
  - `.br` com trilha de fundo `.br-track` envolvendo a barra preenchida `<i>`.
  - `.backup-grid` organizando exportação e importação lado a lado em 2 colunas (empilhando em telas menores).
- **Impressão (`@media print`):**
  - Oculta `nav`, `button`, `.fc`, `.bar`, `.top-actions` e `.search-box`.
  - Garante fundo branco, bordas nítidas e preservação de cores essenciais (`print-color-adjust: exact`) para exportação limpa em PDF.

### 2.3 `app.js`

- **Ícones MDI Inline (`ICONS` + `icon(name)`):**
  - Helper `icon(name)` retornando `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="..."/></svg>` com paths oficiais do Material Design Icons:
    - `search` (`mdi-magnify`) — campo de busca `#q-search`
    - `alert` (`mdi-alert-outline`) — alerta de estoque abaixo do mínimo
    - `print` (`mdi-printer`) — botão Imprimir / Salvar PDF
    - `csv` (`mdi-file-delimited-outline`) — botão Exportar planilha (CSV / Excel)
- **Mensagens de Status sem Emojis:**
  - `save(label = 'Salvo neste navegador')`
  - `loadDemo()` → `'Dados de exemplo carregados'`
  - `clearAll()` → `'Sistema zerado'`
  - `importJson()` → `'Backup importado'`
  - Fallback em `render()` → `'LocalStorage ativo'`
- **Preservação de Foco na Busca:**
  - `searchBar(placeholder = 'Buscar...')` renderiza `.search-box` com `icon('search')` e `<input id="q-search" type="search" ...>`.
  - `render()` verifica antes de atualizar `#view` se `document.activeElement?.id === 'q-search'`, guarda `selectionStart` e `selectionEnd`, e após atualizar `#view` restaura foco e seleção em `#q-search` (se ainda presente na aba atual).
- **Marcação Semântica e Visual nas Views:**
  - `painel()`:
    - Usa `.kpi-grid` e marca o primeiro card (`Gasto da fábrica (período)`) com `.kpi.kpi-main`.
    - Alerta de estoque baixo renderizado com `.alert-card`, cabeçalho com `icon('alert')` e `.alert-tags` contendo `.alert-tag` individual por material.
    - Botão de impressão com `icon('print')` (sem emoji).
  - `topBars()`:
    - Renderiza `<span class="br-track"><i style="width:..."></i></span>` para a trilha de fundo das barras horizontais.
  - Tabelas em `estoque()`, `entradas()`, `consumo()`, `perdas()`, `despesas()`, `contas()` e `cadastros()`:
    - Todas estruturadas com `<thead><tr>...</tr></thead>` e `<tbody>...</tbody>`.
    - Colunas de ação com classe `act` alinhadas à direita.
  - Badges semânticos:
    - `estoque()`: `<span class="badge neg">Baixo</span>` / `<span class="badge pos">OK</span>`.
    - `entradas()` e `despesas()`: `<span class="badge pos">Pago</span>` / `<span class="badge neg">A pagar</span>`.
  - `cadastros()`:
    - Card de exportação/backup organizado com `.backup-grid` em 2 blocos lado a lado: exportação (botão CSV com `icon('csv')` + botão JSON) e importação (label + `input[type="file"]`).

---

## 3. Verificação

Após a implementação, validar manualmente no navegador:
1. Carregamento direto via `index.html` (offline) sem erros de console.
2. Digitação contínua no campo `#q-search` em Estoque, Entradas, Consumo e Perdas preservando foco e posição do cursor.
3. Carregar "Dados exemplo" e "Limpar dados" atualizando a `.status-pill` (`#cs`) sem emojis e sem regressão funcional.
4. Layout de 4 colunas no Painel (card principal ocupando 2 colunas), alerta de estoque mínimo com etiquetas individuais e gráficos com `.br-track`.
5. Responsividade em desktop, tablet (`<= 860px`) e mobile (`<= 480px`), modo claro e modo escuro, e visualização de impressão (`Ctrl+P`).
