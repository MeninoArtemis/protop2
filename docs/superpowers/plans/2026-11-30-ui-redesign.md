# Redesign UI e Melhorias Semânticas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicar o redesign visual, melhorias de acessibilidade, semântica HTML, ícones MDI inline e preservação de foco na busca em `index.html`, `style.css` e `app.js`, mantendo 100% de compatibilidade com os dados e regras de negócio atuais.

**Architecture:** Refatoração modular nos 3 arquivos estáticos existentes (`index.html`, `style.css`, `app.js`) sem dependências externas ou build step, permitindo abertura direta via `file://`. Ícones do Material Design Icons (MDI) são embutidos como SVG inline (`viewBox="0 0 24 24"`, `fill="currentColor"`), e o tema escuro segue `color-scheme: light dark` + `@media (prefers-color-scheme: dark)` com `<meta name="color-scheme" content="light dark">`.

**Tech Stack:** HTML5 semântico, CSS3 (Custom Properties, Grid, Flexbox, `@media (prefers-color-scheme: dark)`, `@media print`), JavaScript Vanilla (ES6+, `localStorage`).

## Global Constraints

- Manter compatibilidade 100% offline abrindo `index.html` diretamente via `file://` (sem CDN, sem ES modules bloqueados por CORS).
- Preservar todos os IDs, contratos e ações existentes: `#cs`, `#nav`, `#view`, `loadDemo()`, `clearAll()`, chave `localStorage` `'fabrica-gastos-v1'`, e todas as funções de negócio.
- Usar ícones Material Design Icons (MDI) embutidos como SVG inline e remover emojis da interface e das mensagens de status.
- Aplicar `font-variant-numeric: tabular-nums` em KPIs, tabelas, prévias de perda e gráficos.
- Garantir preservação de foco e posição do cursor em `#q-search` ao re-renderizar durante a digitação.

---

### Task 1: Atualizar estrutura semântica e cabeçalho em `index.html`

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\index.html:1-24`

**Interfaces:**
- Consumes: `style.css`, `app.js` (`loadDemo()`, `clearAll()`, `#cs`, `#nav`, `#view`).
- Produces: Markup do cabeçalho `.brand` (com ícone MDI `factory` inline e subtítulo `.brand-sub`), `.status-pill` (com `.status-dot` e `<small id="cs" aria-live="polite"></small>`), e `<meta name="color-scheme" content="light dark">`.

- [ ] **Step 1: Atualizar `index.html` com `.brand`, `.status-pill` e `<meta name="color-scheme">`**

Substituir o conteúdo de `c:\Users\luizm\Desktop\miguel\index.html` por:

```html
<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light dark">
  <title>Controle de Gastos e Materiais — Fábrica</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="wrap">
    <header class="top">
      <div class="brand">
        <span class="brand-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M4,18V20H8V18H4M4,14V16H14V14H4M10,18V20H14V18H10M16,14V16H20V14H16M16,18V20H20V18H16M2,22V8L7,12V8L12,12V8L17,12L18,2H21L22,12V22H2Z"/></svg>
        </span>
        <div>
          <h1>Controle de Gastos e Materiais</h1>
          <p class="brand-sub">Gestão de insumos, consumo, perdas e despesas</p>
        </div>
      </div>
      <div class="top-actions">
        <div class="status-pill">
          <span class="status-dot" aria-hidden="true"></span>
          <small id="cs" aria-live="polite"></small>
        </div>
        <button class="s" onclick="loadDemo()">Dados exemplo</button>
        <button class="s" onclick="clearAll()">Limpar dados</button>
      </div>
    </header>
    <nav id="nav" aria-label="Navegação principal"></nav>
    <main id="view"></main>
  </div>
  <script src="app.js"></script>
</body>
</html>
```

- [ ] **Step 2: Validar integridade dos seletores e contratos em `index.html`**

Run:
```powershell
Select-String -Path c:\Users\luizm\Desktop\miguel\index.html -Pattern 'id="cs"|id="nav"|id="view"|loadDemo\(\)|clearAll\(\)|status-pill|color-scheme'
```
Expected: 7 linhas correspondentes confirmando todos os IDs, ações, `.status-pill` e `<meta name="color-scheme">`.

---

### Task 2: Implementar sistema de design completo em `style.css`

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\style.css:1-130`

**Interfaces:**
- Consumes: Classes produzidas por `index.html` (`.brand`, `.brand-icon`, `.brand-sub`, `.status-pill`, `.status-dot`) e por `app.js` (`.kpi-grid`, `.kpi-main`, `.alert-card`, `.alert-head`, `.alert-tags`, `.alert-tag`, `.search-box`, `.ico`, `.badge.pos`, `.badge.neg`, `.badge.warn`, `.br-track`, `.backup-grid`, `.backup-col`, `.act`, `thead`, `tbody`).
- Produces: Tokens de design claro/escuro, tipografia tabular, navegação segmentada, grid responsivo de KPIs (4 / 2 / 1 colunas), formulários padronizados, badges semânticos, trilhas de gráficos e `@media print`.

- [ ] **Step 1: Substituir `style.css` com o novo sistema de design**

Escrever em `c:\Users\luizm\Desktop\miguel\style.css`:

```css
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

@media (prefers-color-scheme: dark) {
  :root {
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

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--tx);
  font: 14.5px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.wrap { max-width: 1080px; margin: 0 auto; padding: 20px 16px 32px; }

/* Header & Brand */
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: var(--ac-soft);
  color: var(--ac);
  display: grid;
  place-items: center;
  flex: none;
}

.brand-icon svg {
  width: 22px;
  height: 22px;
  fill: currentColor;
}

h1 { font-size: 19px; font-weight: 700; line-height: 1.25; margin: 0; letter-spacing: -0.01em; }
.brand-sub { margin: 2px 0 0; font-size: 12.5px; color: var(--mu); }
h2 { font-size: 15.5px; font-weight: 650; margin: 0 0 12px; letter-spacing: -0.01em; }
small { color: var(--mu); font-size: 12px; }

.top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 11px;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--bd);
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--gn);
  box-shadow: 0 0 0 3px var(--gn-soft);
  flex: none;
}

.status-pill small { color: var(--mu); font-weight: 500; white-space: nowrap; }

/* Icons */
.ico {
  width: 16px;
  height: 16px;
  fill: currentColor;
  flex: none;
  display: inline-block;
}

/* Segmented Tab Navigation */
nav {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  padding: 4px;
  margin-bottom: 18px;
  background: var(--surface);
  border: 1px solid var(--bd);
  border-radius: 11px;
  scrollbar-width: thin;
}

nav button {
  flex: none;
  border: 0;
  background: transparent;
  color: var(--mu);
  padding: 7px 13px;
  border-radius: 8px;
  font: inherit;
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}

nav button:hover:not(.on) {
  color: var(--tx);
  background: var(--card);
}

nav button.on {
  background: var(--card);
  color: var(--ac);
  font-weight: 600;
  box-shadow: var(--shadow-sm);
}

/* Cards & Layouts */
.card, .kpi {
  background: var(--card);
  border: 1px solid var(--bd);
  border-radius: var(--radius);
  padding: 16px;
  box-shadow: var(--shadow-sm);
}

.card { margin-bottom: 14px; }

.grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
  margin-bottom: 12px;
}

.cols {
  display: grid;
  gap: 14px;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  margin-bottom: 14px;
}

.cols .card { margin-bottom: 0; }

/* Balanced KPI Grid */
.kpi-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  margin-bottom: 14px;
}

.kpi { display: flex; flex-direction: column; justify-content: center; gap: 4px; }
.kpi small { display: block; font-size: 12.5px; color: var(--mu); }
.kpi b {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}
.kpi .sub { display: block; margin-top: 2px; font-size: 12px; color: var(--mu); }

.kpi.kpi-main {
  grid-column: span 2;
  background: linear-gradient(135deg, var(--card) 60%, var(--rd-soft));
  border-color: var(--bd-strong);
}

.kpi.kpi-main b { font-size: 25px; }

/* Alert Card */
.alert-card {
  background: var(--wn-soft);
  border: 1px solid var(--wn);
  border-radius: var(--radius);
  padding: 14px 16px;
  margin-bottom: 14px;
}

.alert-head {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--wn);
  font-weight: 650;
  font-size: 14px;
  margin-bottom: 10px;
}

.alert-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.alert-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--bd);
  font-size: 12.5px;
  color: var(--tx);
  font-variant-numeric: tabular-nums;
}

.alert-tag strong { color: var(--wn); }

/* Forms & Controls */
label { display: block; font-size: 12.5px; font-weight: 500; color: var(--mu); margin-bottom: 5px; }

input, select {
  width: 100%;
  height: 38px;
  padding: 0 10px;
  border: 1px solid var(--bd);
  border-radius: var(--radius-sm);
  background: var(--bg);
  color: var(--tx);
  font: inherit;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

input:hover, select:hover { border-color: var(--bd-strong); }

input[type="file"] {
  height: auto;
  padding: 6px;
  cursor: pointer;
}

input[type="file"]::file-selector-button {
  height: 30px;
  padding: 0 12px;
  margin-right: 10px;
  border: 1px solid var(--bd-strong);
  border-radius: 6px;
  background: var(--card);
  color: var(--tx);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

input[type="file"]::file-selector-button:hover {
  background: var(--surface);
  border-color: var(--ac);
}

button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font: inherit;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

button.p {
  height: 38px;
  padding: 0 16px;
  background: var(--ac);
  color: var(--acx);
  border: 1px solid var(--ac);
  border-radius: var(--radius-sm);
  font-weight: 600;
}

button.p:hover { background: var(--ac-hover); border-color: var(--ac-hover); }

button.s {
  height: 38px;
  padding: 0 13px;
  background: var(--card);
  border: 1px solid var(--bd);
  color: var(--tx);
  border-radius: var(--radius-sm);
  font-weight: 500;
}

button.s:hover { background: var(--surface); border-color: var(--bd-strong); }

button.x {
  background: transparent;
  border: 1px solid transparent;
  color: var(--rd);
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
}

button.x:hover { background: var(--rd-soft); }

:focus-visible {
  outline: 2px solid var(--ac);
  outline-offset: 2px;
}

/* Search & Toolbar */
.bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.bar input, .bar select { width: auto; }

.search-box {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex: 1 1 260px;
  max-width: 380px;
}

.search-box .ico {
  position: absolute;
  left: 11px;
  color: var(--mu);
  pointer-events: none;
}

.search-box input {
  width: 100%;
  padding-left: 34px;
  background: var(--card);
}

/* Loss Preview */
.prev {
  margin: 12px 0;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--mu);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
}

.prev b { color: var(--rd); }

/* Tables */
.tw { overflow-x: auto; padding: 0; }

table { width: 100%; border-collapse: collapse; font-size: 13.5px; }

thead th {
  background: var(--surface);
  color: var(--mu);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 11px 12px;
  border-bottom: 1px solid var(--bd);
  text-align: left;
  white-space: nowrap;
}

tbody td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--bd);
  white-space: nowrap;
  vertical-align: middle;
}

tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover td { background: var(--surface); }

td.r, th.r { text-align: right; font-variant-numeric: tabular-nums; }
td.act, th.act { text-align: right; width: 1%; }

/* Semantic Colors & Badges */
.pos { color: var(--gn); }
.neg { color: var(--rd); }

.badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.5;
}

.badge.pos { background: var(--gn-soft); color: var(--gn); }
.badge.neg { background: var(--rd-soft); color: var(--rd); }
.badge.warn { background: var(--wn-soft); color: var(--wn); }

.msg { color: var(--rd); font-size: 13px; margin-top: 8px; min-height: 18px; }
.empty { color: var(--mu); padding: 18px 12px; text-align: center; }

/* Bar Charts */
.br {
  display: grid;
  grid-template-columns: minmax(90px, 130px) 1fr auto;
  gap: 10px;
  align-items: center;
  margin: 8px 0;
  font-size: 13px;
}

.br span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--tx); }

.br-track {
  display: block;
  width: 100%;
  height: 10px;
  border-radius: 999px;
  background: var(--surface);
  overflow: hidden;
}

.br-track i {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--ac);
  min-width: 3px;
}

.br b { font-variant-numeric: tabular-nums; font-weight: 600; }

/* Backup Grid */
.backup-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
}

.backup-col {
  padding: 14px;
  border-radius: var(--radius-sm);
  background: var(--bg);
  border: 1px solid var(--bd);
}

.backup-col h3 {
  margin: 0 0 8px;
  font-size: 13.5px;
  font-weight: 600;
}

.backup-col .bar { margin-bottom: 0; }

/* Responsive Breakpoints */
@media (max-width: 860px) {
  .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .kpi.kpi-main { grid-column: span 2; }
  .backup-grid { grid-template-columns: 1fr; }
}

@media (max-width: 480px) {
  .wrap { padding: 14px 12px 24px; }
  .kpi-grid { grid-template-columns: 1fr; }
  .kpi.kpi-main { grid-column: auto; }
  .kpi.kpi-main b { font-size: 22px; }
  .search-box { max-width: none; }
}

/* Print / PDF */
@media print {
  :root {
    --bg: #ffffff;
    --surface: #f4f4f2;
    --card: #ffffff;
    --tx: #111111;
    --mu: #555555;
    --bd: #d4d4d0;
    --shadow-sm: none;
  }
  body { background: #ffffff; color: #111111; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  .wrap { max-width: none; padding: 0; }
  nav, button, .fc, .bar, .top-actions, .search-box { display: none !important; }
  .card, .kpi, .alert-card { break-inside: avoid; box-shadow: none; }
}
```

- [ ] **Step 2: Verificar tokens e media queries em `style.css`**

Run:
```powershell
Select-String -Path c:\Users\luizm\Desktop\miguel\style.css -Pattern 'color-scheme|tabular-nums|kpi-grid|kpi-main|br-track|backup-grid|alert-card|badge\.warn|@media print'
```
Expected: Todas as regras principais encontradas sem erros de sintaxe.

---

### Task 3: Atualizar marcação semântica, ícones MDI e preservação de foco em `app.js`

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\app.js:58-80,111-235,267-310,335-373,411-452,476-514,525-547,618-689`

**Interfaces:**
- Consumes: Classes de `style.css` (`.kpi-grid`, `.kpi-main`, `.alert-card`, `.alert-head`, `.alert-tags`, `.alert-tag`, `.search-box`, `.ico`, `.badge`, `.br-track`, `.backup-grid`, `.backup-col`, `.act`) e elementos de `index.html` (`#cs`, `#nav`, `#view`).
- Produces: Helper `ICONS` + `icon(name)`, foco preservado em `#q-search` no `render()`, tabelas com `<thead>`/`<tbody>`, badges semânticos, alerta em tags individuais e backup lado a lado.

- [ ] **Step 1: Adicionar mapa `ICONS` + helper `icon(name)` e limpar emojis das mensagens de status**

No bloco de utilitários de `app.js` (próximo à linha 58):

```js
const ICONS = {
  search: 'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z',
  alert: 'M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16',
  print: 'M18,3H6V7H18M19,12A1,1 0 0,1 18,11A1,1 0 0,1 19,10A1,1 0 0,1 20,11A1,1 0 0,1 19,12M16,19H8V14H16M19,8H5A3,3 0 0,0 2,11V17H6V21H18V17H22V11A3,3 0 0,0 19,8Z',
  csv: 'M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20M10,19L12,15H9V10H15V15L13,19H10Z'
};

const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;

function save(label = 'Salvo neste navegador') {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {}
  const el = $('#cs');
  if (el) el.textContent = label;
}

function loadDemo() {
  if (!confirm('Carregar dados de exemplo da fábrica?')) return;
  S = demoState();
  save('Dados de exemplo carregados');
  render();
}

function clearAll() {
  if (!confirm('Apagar todos os dados e voltar ao sistema zerado?')) return;
  S = emptyState();
  try { localStorage.removeItem(KEY); } catch (_) {}
  const el = $('#cs');
  if (el) el.textContent = 'Sistema zerado';
  render();
}
```

- [ ] **Step 2: Atualizar `topBars()`, `searchBar()`, `painel()` e `estoque()`**

- Em `topBars()`: envolver `<i>` em `<span class="br-track">...</span>`.
- Em `searchBar(placeholder = 'Buscar...')`: renderizar `.search-box` com `icon('search')` e `<input id="q-search" type="search" placeholder="${esc(placeholder)}" value="${esc(Q)}" oninput="Q=this.value.toLowerCase();render()">`.
- Em `painel()`:
  - Trocar `.grid` por `.kpi-grid` e adicionar `kpi-main` ao primeiro KPI (`Gasto da fábrica (período)`).
  - Renderizar alerta de estoque mínimo com `.alert-card`, `.alert-head` + `icon('alert')` e `.alert-tags` com `.alert-tag` individual por material.
  - Botão de impressão: `<button class="s" onclick="print()">${icon('print')} Imprimir / Salvar PDF</button>`.
- Em `estoque()`: usar `<thead>`/`<tbody>`, `<div class="card tw" tabindex="0" role="region" aria-label="Estoque de materiais">`, e badges `<span class="badge neg">Baixo</span>` / `<span class="badge pos">OK</span>`.

- [ ] **Step 3: Atualizar `entradas()`, `consumo()`, `perdas()`, `despesas()`, `contas()` e `cadastros()`**

- Estruturar todas as tabelas com `<thead>` e `<tbody>` e `<div class="card tw" tabindex="0" role="region" aria-label="...">`.
- Aplicar classe `act` na última coluna (`<th class="act"></th>` e `<td class="act">...</td>`) em todas as tabelas com botões de ação.
- Aplicar `<span class="badge pos">Pago</span>` e `<span class="badge neg">A pagar</span>` em `entradas()` e `despesas()`.
- Em `importJson()`: atualizar status para `save('Backup importado')`.
- Em `cadastros()`: organizar o card de exportação/backup com `.backup-grid` (duas `.backup-col`: Exportar dados com `${icon('csv')} Exportar planilha (CSV / Excel)` + `Exportar backup (JSON)`, e Importar backup com `<label>` + `<input type="file" accept=".json" onchange="importJson(this)">`).

- [ ] **Step 4: Preservar foco e posição do cursor de `#q-search` em `render()`**

Atualizar `render()` no final de `app.js`:

```js
function render() {
  const active = document.activeElement;
  const keepSearch = active && active.id === 'q-search';
  const selStart = keepSearch ? active.selectionStart : null;
  const selEnd = keepSearch ? active.selectionEnd : null;

  $('#nav').innerHTML = TABS
    .map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" onclick="go('${k}')">${l}</button>`)
    .join('');
  $('#view').innerHTML = VIEWS[tab]();
  if (!$('#cs').textContent) $('#cs').textContent = 'LocalStorage ativo';
  if (tab === 'perdas') prevLoss();

  if (keepSearch) {
    const input = $('#q-search');
    if (input) {
      input.focus();
      if (selStart !== null && selEnd !== null) {
        input.setSelectionRange(selStart, selEnd);
      }
    }
  }
}
```

- [ ] **Step 5: Verificar sintaxe JS de `app.js`**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
```
Expected: Saída vazia e código de saída `0`.

---

### Task 4: Verificação funcional e visual completa

**Files:**
- Verify: `c:\Users\luizm\Desktop\miguel\index.html`, `c:\Users\luizm\Desktop\miguel\style.css`, `c:\Users\luizm\Desktop\miguel\app.js`

- [ ] **Step 1: Verificar ausência de emojis residuais na UI**

Run:
```powershell
Select-String -Path c:\Users\luizm\Desktop\miguel\index.html,c:\Users\luizm\Desktop\miguel\app.js -Pattern '🏭|💾|✨|🧹|🔍|⚠️|🖨️|📊|📥'
```
Expected: Nenhuma correspondência.

- [ ] **Step 2: Validar no navegador via subagente browser (ou abertura direta)**

Testar:
1. Abertura de `index.html` sem erros no console.
2. Clique em "Dados exemplo" → atualização da `.status-pill`, Painel com grid de 4 colunas (card principal ocupando 2 colunas), gráficos com `.br-track` e alerta de estoque mínimo (se aplicável).
3. Navegação pelas abas e digitação contínua em `#q-search` em Estoque/Entradas/Consumo/Perdas confirmando que o cursor não perde foco.
4. Verificação de badges semânticos (`OK`/`Baixo`, `Pago`/`A pagar`), tabela com `thead`/`tbody`, e card `.backup-grid` na aba Materiais e planilha.
5. Verificação de layout responsivo (desktop e mobile `<= 480px`).
