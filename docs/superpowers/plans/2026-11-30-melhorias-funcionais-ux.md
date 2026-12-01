# Melhorias Funcionais e de UX — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar as 8 melhorias funcionais e de usabilidade (seletor manual de tema, filtro de período no Painel com atalhos rápidos, busca em Gastos gerais + limpeza rápida de filtros, formulários inteligentes com prévias em tempo real, badges de alerta nas abas, situação de vencimento em A pagar + totalizadores `<tfoot>`, edição rápida com confirmação ao excluir, e ordenação por colunas) em `index.html`, `style.css` e `app.js`.

**Architecture:** Evolução incremental nos 3 arquivos estáticos existentes (`index.html`, `style.css`, `app.js`), sem dependências externas nem build step. Os helpers compartilhados de tema, período, limpeza de filtros, vencimento, edição e ordenação ficam centralizados em `app.js`, e cada view constrói linhas estruturadas (filtragem -> ordenação -> totalização `<tfoot>` -> renderização `<tbody>`), garantindo ordenação numérica/cronológica precisa e totais sincronizados com os filtros ativos.

**Tech Stack:** HTML5 semântico, CSS3 (Custom Properties, Grid, Flexbox, `data-theme`, `@media (prefers-color-scheme: dark)`, `@media print`), JavaScript Vanilla (ES6+, `localStorage`).

## Global Constraints

- Manter compatibilidade 100% offline abrindo `index.html` diretamente via `file://` (sem CDN, sem bundler, sem ES modules).
- Preservar integralmente a chave de dados `localStorage` `'fabrica-gastos-v1'` e o formato do estado `{ materials, entries, consumptions, losses, expenses }`.
- Persistir a escolha manual de tema na chave `localStorage` `'fabrica-gastos-theme'` com valores `'auto'`, `'light'` e `'dark'`, controlada por `#theme-btn`, `cycleTheme()` e `applyTheme()`.
- Manter preservação de foco e seleção de `#q-search` em `render()`.
- Manter validação de estoque não negativo tanto na exclusão quanto na edição de registros em `Compras / Entradas`.
- Aplicar `tfoot` nas 6 tabelas especificadas (`Estoque materiais`, `Compras / Entradas`, `Consumo`, `Perda de material`, `Gastos gerais` e `A pagar`) e ordenação (`sortTh()` / `toggleSort()`, indicadores `↕️` / `↑` / `↓`) nas 7 tabelas (incluindo `Materiais e planilha`).

---

## Mapa de Arquivos

- `c:\Users\luizm\Desktop\miguel\index.html`: adicionar botão `#theme-btn` em `.top-actions`.
- `c:\Users\luizm\Desktop\miguel\style.css`: suportar override de tema via `data-theme`, estilizar badges de abas (`.tab-badge`), badge neutra (`.badge.muted`), botão editar (`button.e`), controles desabilitados, formulário em modo edição (`.card.fc.editing`), rodapé de totais (`tfoot`), cabeçalhos ordenáveis (`th.sortable`, `.sort-btn`, `.sort-ind`) e utilitários `.bar-end`, `.btn-sm`, `.form-actions`.
- `c:\Users\luizm\Desktop\miguel\app.js`: adicionar lógica de tema, período com atalhos, limpeza de filtros, badges nas abas, prévias em tempo real (`#pe`, `#pc`), preenchimento automático de fornecedor (`onEntryMatChange()`), bloqueio de vencimento (`syncDue()`), situação de vencimento (`dueStatus()`), edição rápida + `confirm()` ao excluir, totalizadores `<tfoot>` e ordenação por colunas (`sortTh()`, `toggleSort()`, `sortRows()`).

---

### Task 1: Seletor manual de tema e estilos das novas melhorias (`index.html`, `style.css`, `app.js`)

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\index.html:22-29`
- Modify: `c:\Users\luizm\Desktop\miguel\style.css:1-48,145-171,268-368,391-455,525-549`
- Modify: `c:\Users\luizm\Desktop\miguel\app.js:1-10,730-754`

**Interfaces:**
- Consumes: Variáveis CSS existentes em `style.css` e `localStorage`.
- Produces:
  - `#theme-btn` em `index.html` chamando `cycleTheme()`.
  - Regras CSS para `:root[data-theme="dark"]`, `:root[data-theme="light"]`, `.tab-badge`, `.badge.muted`, `button.e`, `.btn-sm`, `.bar-end`, `.form-actions`, `.card.fc.editing`, `tfoot td`, `th.sortable`, `.sort-btn`, `.sort-ind`, `input:disabled`.
  - Funções `applyTheme()` e `cycleTheme()` em `app.js`, persistindo em `THEME_KEY = 'fabrica-gastos-theme'`.

- [ ] **Step 1: Adicionar botão `#theme-btn` em `index.html`**

Em `c:\Users\luizm\Desktop\miguel\index.html`, atualizar o bloco `.top-actions` (linhas 22–29):

```html
      <div class="top-actions">
        <div class="status-pill">
          <span class="status-dot" aria-hidden="true"></span>
          <small id="cs" aria-live="polite"></small>
        </div>
        <button class="s" id="theme-btn" onclick="cycleTheme()" title="Alternar tema">Tema: Auto</button>
        <button class="s" onclick="loadDemo()">Dados exemplo</button>
        <button class="s" onclick="clearAll()">Limpar dados</button>
      </div>
```

- [ ] **Step 2: Atualizar suporte a tema manual em `style.css`**

Em `c:\Users\luizm\Desktop\miguel\style.css`, substituir o bloco `@media (prefers-color-scheme: dark)` (linhas 26–47) por:

```css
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
```

E em `@media print` (linha 527), atualizar o seletor `:root` para `:root, :root[data-theme="dark"]` para garantir impressão clara mesmo com tema escuro selecionado manualmente.

- [ ] **Step 3: Adicionar estilos para badges de aba, botões de ação, prévias, `tfoot` e cabeçalhos ordenáveis em `style.css`**

Em `c:\Users\luizm\Desktop\miguel\style.css`:
1. Logo após `nav button.on { ... }`:
```css
.tab-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 19px;
  height: 19px;
  padding: 0 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.tab-badge.warn { background: var(--wn-soft); color: var(--wn); }
.tab-badge.neg { background: var(--rd-soft); color: var(--rd); }
```
2. Após `input:hover, select:hover`:
```css
input:disabled, select:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  background: var(--surface);
}
```
3. Após `button.x:hover`:
```css
button.e {
  background: transparent;
  border: 1px solid transparent;
  color: var(--ac);
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
}

button.e:hover { background: var(--ac-soft); }

button.btn-sm {
  min-height: 30px;
  padding: 3px 10px;
  font-size: 12.5px;
  margin-left: 6px;
}

.form-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.card.fc.editing {
  border-color: var(--ac);
}

.bar-end { margin-left: auto; }
```
4. Substituir `.prev b { color: var(--rd); }` por:
```css
.prev b { color: var(--tx); }
.prev .neg { color: var(--rd); }
.prev .pos { color: var(--gn); }
```
5. Logo após `td.act, th.act { text-align: right; width: 1%; }`:
```css
tfoot td {
  padding: 10px 12px;
  background: var(--surface);
  border-top: 1px solid var(--bd-strong);
  font-weight: 650;
  white-space: nowrap;
}

th.sortable { padding: 0; }

.sort-btn {
  width: 100%;
  padding: 11px 12px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-transform: inherit;
  letter-spacing: inherit;
  justify-content: flex-start;
  gap: 4px;
}

.sort-btn:hover { color: var(--tx); }
th.sortable.r .sort-btn { justify-content: flex-end; }
th.sortable.sorted .sort-btn { color: var(--ac); }
.sort-ind { font-size: 11px; opacity: 0.6; }
th.sortable.sorted .sort-ind { opacity: 1; }
```
6. Logo após `.badge.warn`:
```css
.badge.muted { background: var(--surface); color: var(--mu); }
```

- [ ] **Step 4: Implementar `applyTheme()` e `cycleTheme()` em `app.js`**

Em `c:\Users\luizm\Desktop\miguel\app.js`, logo após `const KEY = 'fabrica-gastos-v1';`:

```js
const THEME_KEY = 'fabrica-gastos-theme';
const THEMES = ['auto', 'light', 'dark'];
const THEME_LABELS = { auto: 'Tema: Auto', light: 'Tema: Claro', dark: 'Tema: Escuro' };
let theme = 'auto';
try {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (THEMES.includes(savedTheme)) theme = savedTheme;
} catch (_) {}

function applyTheme() {
  if (theme === 'auto') {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }
  const btn = $('#theme-btn');
  if (btn) btn.textContent = THEME_LABELS[theme];
}

function cycleTheme() {
  const idx = THEMES.indexOf(theme);
  theme = THEMES[(idx + 1) % THEMES.length];
  try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
  applyTheme();
}
```

E no final de `app.js`, chamar `applyTheme();` antes de `render();`.

- [ ] **Step 5: Validar sintaxe e seletores da Task 1**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
Select-String -Path c:\Users\luizm\Desktop\miguel\index.html,c:\Users\luizm\Desktop\miguel\app.js -Pattern 'theme-btn|cycleTheme|applyTheme|fabrica-gastos-theme'
```
Expected: `node --check` termina com código `0` (sem saída); `Select-String` retorna correspondências em `index.html` e `app.js`.

---

### Task 2: Helpers compartilhados (período com atalhos, limpeza de filtros, ordenação, vencimento, edição, badges de abas) e barra superior do Painel (`app.js`)

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\app.js:43-58,74-89,110-220,730-754`

**Interfaces:**
- Consumes: `S`, `P`, `Q`, `tab`, `matStats()`, `today()`, `esc()`, `num()`, `icon()`, `render()`.
- Produces:
  - `EDIT = { entradas: null, despesas: null, cadastros: null }` e `cancelEdit(scope)`
  - `SORT = { contas: { key: 'due', dir: 1 } }`, `toggleSort(table, key)`, `sortTh(table, key, label, cls = '')`, `sortRows(list, table, accessors)`
  - `setPeriod(preset)`, `periodBar(extra = '')`
  - `hasActiveFilters(usePeriod = false)`, `clearFilters()`, `emptyRow(colspan, text, usePeriod = false)`
  - `syncDue(payId, dueId)`, `dueStatus(due)`
  - `matOptions(selectedId = '')`
  - `render()` com badges de alerta nas abas `Estoque materiais` e `A pagar`, e ganchos pós-render (`prevEntry`, `prevConsumption`, `prevLoss`, `syncDue`).
  - `painel()` com `periodBar()` + botão `Imprimir / Salvar PDF` na barra superior.

- [ ] **Step 1: Adicionar estados `EDIT` e `SORT` e reset em `go()`, `loadDemo()`, `clearAll()`**

Logo após `let Q = '';` em `app.js`:

```js
let EDIT = { entradas: null, despesas: null, cadastros: null };
let SORT = { contas: { key: 'due', dir: 1 } };

function resetEdits() {
  EDIT = { entradas: null, despesas: null, cadastros: null };
}

function cancelEdit(scope) {
  EDIT[scope] = null;
  render();
}
```

Chamar `resetEdits();` dentro de `go(t)`, `loadDemo()` e `clearAll()`.

- [ ] **Step 2: Atualizar `matOptions(selectedId = '')` para suportar pré-seleção na edição**

Substituir `matOptions` em `app.js`:

```js
const matOptions = (selectedId = '') => S.materials
  .map(m => `<option value="${m.id}"${m.id === selectedId ? ' selected' : ''}>${esc(m.name)} (saldo: ${num(matStats(m.id).stock)} ${esc(m.unit)})</option>`)
  .join('');
```

- [ ] **Step 3: Implementar `setPeriod()`, `periodBar(extra)`, `hasActiveFilters()`, `clearFilters()`, `emptyRow()`, `syncDue()`, `dueStatus()`, `toggleSort()`, `sortTh()` e `sortRows()`**

Substituir `periodBar()` em `app.js` e adicionar os helpers logo abaixo de `filterText()`:

```js
function setPeriod(preset) {
  const t = today();
  if (preset === 'month') {
    P = { from: t.slice(0, 8) + '01', to: t };
  } else if (preset === '30d') {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    P = { from: d.toISOString().slice(0, 10), to: t };
  } else {
    P = { from: '', to: '' };
  }
  render();
}

function periodBar(extra = '') {
  return `
    <div class="bar">
      <span>Período:</span>
      <input type="date" value="${P.from}" onchange="P.from=this.value;render()">
      <span>até</span>
      <input type="date" value="${P.to}" onchange="P.to=this.value;render()">
      <button class="s" onclick="setPeriod('month')">Este mês</button>
      <button class="s" onclick="setPeriod('30d')">30 dias</button>
      <button class="s" onclick="setPeriod('all')">Tudo</button>
      ${extra}
    </div>
  `;
}

function hasActiveFilters(usePeriod = false) {
  return Boolean(Q || (usePeriod && (P.from || P.to)));
}

function clearFilters() {
  Q = '';
  P = { from: '', to: '' };
  render();
}

function emptyRow(colspan, text, usePeriod = false) {
  if (hasActiveFilters(usePeriod)) {
    return `<tr><td colspan="${colspan}" class="empty">Nenhum resultado para os filtros ativos. <button class="s btn-sm" onclick="clearFilters()">Limpar filtros</button></td></tr>`;
  }
  return `<tr><td colspan="${colspan}" class="empty">${text}</td></tr>`;
}

function syncDue(payId, dueId) {
  const payEl = $('#' + payId);
  const dueEl = $('#' + dueId);
  if (!payEl || !dueEl) return;
  const isPaid = payEl.value === '1';
  dueEl.disabled = isPaid;
  if (isPaid) dueEl.value = '';
}

function dueStatus(due) {
  if (!due) return { label: 'Sem data', cls: 'muted', rank: 3 };
  const t = today();
  if (due < t) return { label: 'Vencida', cls: 'neg', rank: 0 };
  if (due === t) return { label: 'Vence hoje', cls: 'warn', rank: 1 };
  return { label: 'Em dia', cls: 'pos', rank: 2 };
}

function toggleSort(table, key) {
  const cur = SORT[table];
  if (cur && cur.key === key) {
    SORT[table] = { key, dir: cur.dir * -1 };
  } else {
    SORT[table] = { key, dir: 1 };
  }
  render();
}

function sortTh(table, key, label, cls = '') {
  const cur = SORT[table];
  const active = cur && cur.key === key;
  const ind = active ? (cur.dir === 1 ? '↑' : '↓') : '↕️';
  const ariaSort = active ? (cur.dir === 1 ? 'ascending' : 'descending') : 'none';
  return `<th scope="col" class="sortable${cls ? ' ' + cls : ''}${active ? ' sorted' : ''}" aria-sort="${ariaSort}"><button type="button" class="sort-btn" onclick="toggleSort('${table}','${key}')"><span>${esc(label)}</span><span class="sort-ind" aria-hidden="true">${ind}</span></button></th>`;
}

function sortRows(list, table, accessors) {
  const cur = SORT[table];
  if (!cur || !accessors[cur.key]) return list;
  const get = accessors[cur.key];
  const dir = cur.dir;
  return [...list].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
    return String(va ?? '').localeCompare(String(vb ?? ''), 'pt-BR', { numeric: true, sensitivity: 'base' }) * dir;
  });
}
```

- [ ] **Step 4: Adicionar `periodBar()` + botão `Imprimir / Salvar PDF` na barra superior de `painel()`**

Em `painel()` (`app.js`), incluir no início do template retornado:

```js
    ${periodBar(`<button class="s bar-end" onclick="print()">${icon('print')} Imprimir / Salvar PDF</button>`)}
```

E remover o botão `<button class="s" onclick="print()">...</button>` duplicado no final de `painel()`.

- [ ] **Step 5: Adicionar badges de alerta nas abas e inicializadores pós-render em `render()`**

Atualizar `render()` em `app.js`:

```js
function render() {
  const active = document.activeElement;
  const keepSearch = active && active.id === 'q-search';
  const selStart = keepSearch ? active.selectionStart : null;
  const selEnd = keepSearch ? active.selectionEnd : null;

  const lowCount = S.materials.filter(m => (Number(m.min) || 0) > 0 && matStats(m.id).stock <= Number(m.min)).length;
  const openBillsCount = S.entries.filter(e => !e.paid).length + S.expenses.filter(x => !x.paid).length;

  $('#nav').innerHTML = TABS
    .map(([k, l]) => {
      let badge = '';
      if (k === 'estoque' && lowCount > 0) badge = `<span class="tab-badge warn" title="${lowCount} abaixo do mínimo">${lowCount}</span>`;
      if (k === 'contas' && openBillsCount > 0) badge = `<span class="tab-badge neg" title="${openBillsCount} em aberto">${openBillsCount}</span>`;
      return `<button class="${k === tab ? 'on' : ''}" onclick="go('${k}')">${l}${badge}</button>`;
    })
    .join('');

  $('#view').innerHTML = VIEWS[tab]();
  if (!$('#cs').textContent) $('#cs').textContent = 'LocalStorage ativo';
  if (tab === 'entradas') {
    if (typeof prevEntry === 'function') prevEntry();
    syncDue('ey', 'ev');
  }
  if (tab === 'consumo' && typeof prevConsumption === 'function') prevConsumption();
  if (tab === 'perdas') prevLoss();
  if (tab === 'despesas') syncDue('xy', 'xe');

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

- [ ] **Step 6: Validar sintaxe JS**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
```
Expected: Código de saída `0`, sem erros.

---

### Task 3: Ordenação, limpeza de filtros, situação de vencimento e `<tfoot>` em `Estoque materiais` e `A pagar` (`app.js`)

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\app.js` (`estoque()` e `contas()`)

**Interfaces:**
- Consumes: `sortTh()`, `sortRows()`, `emptyRow()`, `dueStatus()`, `filterText()`, `matStats()`, `sum()`, `brl()`, `num()`, `dt()`, `esc()`.
- Produces: Views atualizadas `estoque()` e `contas()` com cabeçalhos clicáveis, `<tfoot>` totalizador e coluna `Situação` em `A pagar`.

- [ ] **Step 1: Refatorar `estoque()` com ordenação, `emptyRow()` e `<tfoot>`**

Substituir `estoque()` em `app.js`:

```js
function estoque() {
  const list = S.materials
    .map(m => {
      const st = matStats(m.id);
      const isLow = (Number(m.min) || 0) > 0 && st.stock <= Number(m.min);
      return {
        m,
        st,
        isLow,
        search: [m.name, m.cat || '—', num(st.stock), m.unit, num(st.lostQty), brl(st.avgCost), brl(st.stockValue), isLow ? 'Baixo' : 'OK']
      };
    })
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'estoque', {
    name: x => x.m.name,
    cat: x => x.m.cat || '',
    stock: x => x.st.stock,
    lostQty: x => x.st.lostQty,
    avgCost: x => x.st.avgCost,
    stockValue: x => x.st.stockValue,
    status: x => (x.isLow ? 0 : 1)
  });

  const totalValue = sum(sorted, x => x.st.stockValue);
  const rows = sorted.map(({ m, st, isLow }) => `
    <tr>
      <td>${esc(m.name)}</td>
      <td>${esc(m.cat || '—')}</td>
      <td class="r"><b>${num(st.stock)}</b> ${esc(m.unit)}</td>
      <td class="r">${num(st.lostQty)}</td>
      <td class="r">${brl(st.avgCost)}</td>
      <td class="r">${brl(st.stockValue)}</td>
      <td>${isLow ? '<span class="badge neg">Baixo</span>' : '<span class="badge pos">OK</span>'}</td>
    </tr>
  `);

  return `
    ${searchBar('Buscar material ou categoria...')}
    <div class="card tw" tabindex="0" role="region" aria-label="Estoque de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('estoque', 'name', 'Material')}
            ${sortTh('estoque', 'cat', 'Categoria')}
            ${sortTh('estoque', 'stock', 'Saldo atual', 'r')}
            ${sortTh('estoque', 'lostQty', 'Perda acum.', 'r')}
            ${sortTh('estoque', 'avgCost', 'Custo médio', 'r')}
            ${sortTh('estoque', 'stockValue', 'Valor estoque', 'r')}
            ${sortTh('estoque', 'status', 'Status')}
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(7, 'Nenhum material cadastrado.', false)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="5">Total (${sorted.length} ${sorted.length === 1 ? 'material' : 'materiais'})</td>
              <td class="r">${brl(totalValue)}</td>
              <td></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
```

- [ ] **Step 2: Refatorar `contas()` com coluna `Situação`, ordenação e `<tfoot>`**

Substituir `contas()` em `app.js`:

```js
function contas() {
  const raw = [
    ...S.entries.filter(e => !e.paid).map(e => ({ kind: 'e', id: e.id, due: e.due || '', desc: `Compra material: ${mname(e.mid)} (${e.supplier || '—'})`, v: entryTotal(e) })),
    ...S.expenses.filter(x => !x.paid).map(x => ({ kind: 'x', id: x.id, due: x.due || '', desc: `Gasto (${x.cat}): ${x.desc}`, v: Number(x.val) || 0 }))
  ].map(r => ({ ...r, st: dueStatus(r.due) }));

  const sorted = sortRows(raw, 'contas', {
    due: r => r.due || '9999-99-99',
    status: r => r.st.rank,
    desc: r => r.desc,
    v: r => r.v
  });

  const totalDue = sum(sorted, r => r.v);

  return `
    <div class="card tw" tabindex="0" role="region" aria-label="Contas a pagar">
      <table>
        <thead>
          <tr>
            ${sortTh('contas', 'due', 'Vencimento')}
            ${sortTh('contas', 'status', 'Situação')}
            ${sortTh('contas', 'desc', 'Descrição')}
            ${sortTh('contas', 'v', 'Valor a pagar', 'r')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${sorted.map(r => `
            <tr>
              <td>${dt(r.due)}</td>
              <td><span class="badge ${r.st.cls}">${r.st.label}</span></td>
              <td>${esc(r.desc)}</td>
              <td class="r"><b>${brl(r.v)}</b></td>
              <td class="act"><button class="s" onclick="togglePaid('${r.kind}','${r.id}')">Marcar pago</button></td>
            </tr>
          `).join('') || '<tr><td colspan="5" class="empty">Nenhuma conta a pagar em aberto.</td></tr>'}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3">Total (${sorted.length} ${sorted.length === 1 ? 'conta' : 'contas'})</td>
              <td class="r">${brl(totalDue)}</td>
              <td></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
```

- [ ] **Step 3: Validar sintaxe JS**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
```
Expected: Código de saída `0`.

---

### Task 4: Melhorias completas em `Compras / Entradas` (`app.js`)

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\app.js` (bloco `COMPRAS / ENTRADAS`)

**Interfaces:**
- Consumes: `EDIT`, `cancelEdit()`, `syncDue()`, `matOptions()`, `periodBar()`, `searchBar()`, `sortTh()`, `sortRows()`, `emptyRow()`, `filterText()`, `mat()`, `matStats()`, `entryTotal()`.
- Produces: `prevEntry()`, `onEntryMatChange()`, `editEntry(id)`, `addEntry()` (com suporte a edição + validação de estoque não negativo), `delEntry(id)` (com `confirm()`), e `entradas()` (prévia `#pe`, modo edição com `Salvar alterações`/`Cancelar`, ordenação e `<tfoot>`).

- [ ] **Step 1: Implementar `prevEntry()`, `onEntryMatChange()`, `editEntry()`, `addEntry()`, `delEntry()` e `entradas()`**

Substituir o bloco `/* COMPRAS / ENTRADAS */` em `app.js`:

```js
/* COMPRAS / ENTRADAS */
function prevEntry() {
  const el = $('#pe');
  if (!el) return;
  const m = mat(val('em'));
  if (!m) { el.innerHTML = ''; return; }
  const qty = nval('eq');
  const unit = nval('eu');
  const extra = nval('ex');
  const total = qty * unit + extra;
  const eff = qty > 0 ? total / qty : 0;
  el.innerHTML = `Total da compra: <b>${brl(total)}</b> · Custo efetivo unitário: <span>${brl(eff)}/${esc(m.unit)}</span>`;
}

function onEntryMatChange() {
  const m = mat(val('em'));
  const sup = $('#es');
  if (sup && m) sup.value = m.supplier || '';
  prevEntry();
}

function editEntry(id) {
  EDIT.entradas = id;
  render();
  scrollTo(0, 0);
}

function addEntry() {
  const mid = val('em'), qty = nval('eq'), unit = nval('eu');
  if (!mid || qty <= 0) return msg('Selecione um material e informe quantidade maior que zero.');
  const paid = val('ey') === '1';
  const payload = {
    date: val('ed') || today(),
    mid,
    qty,
    unit,
    extra: nval('ex'),
    supplier: val('es').trim(),
    paid,
    due: paid ? '' : val('ev')
  };

  if (EDIT.entradas) {
    const idx = S.entries.findIndex(e => e.id === EDIT.entradas);
    if (idx === -1) {
      EDIT.entradas = null;
      return render();
    }
    const prev = S.entries[idx];
    S.entries[idx] = { ...prev, ...payload };
    if (S.materials.some(m => matStats(m.id).stock < 0)) {
      S.entries[idx] = prev;
      return msg('Não é possível salvar: o estoque de algum material ficaria negativo.');
    }
    EDIT.entradas = null;
    save('Alterações salvas');
    return render();
  }

  S.entries.unshift({ id: uid(), ...payload });
  save();
  render();
}

function delEntry(id) {
  if (!confirm('Excluir esta entrada de material?')) return;
  const old = S.entries;
  S.entries = S.entries.filter(e => e.id !== id);
  if (S.materials.some(m => matStats(m.id).stock < 0)) {
    S.entries = old;
    return alert('Não é possível excluir: o estoque de algum material ficaria negativo.');
  }
  if (EDIT.entradas === id) EDIT.entradas = null;
  save();
  render();
}

function entradas() {
  if (!S.materials.length) return '<div class="card empty">Cadastre um material primeiro na aba Materiais e planilha.</div>';

  const editing = EDIT.entradas ? S.entries.find(e => e.id === EDIT.entradas) : null;
  const defaultMat = editing ? mat(editing.mid) : S.materials[0];
  const supplierVal = editing ? (editing.supplier || '') : (defaultMat?.supplier || '');

  const list = fe()
    .map(e => ({
      e,
      matName: mname(e.mid),
      total: entryTotal(e),
      search: [dt(e.date), mname(e.mid), num(e.qty), brl(entryTotal(e)), e.supplier || '—', e.paid ? 'Pago' : 'A pagar']
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'entradas', {
    date: x => x.e.date,
    mat: x => x.matName,
    qty: x => Number(x.e.qty) || 0,
    total: x => x.total,
    supplier: x => x.e.supplier || '',
    paid: x => (x.e.paid ? 1 : 0)
  });

  const totalQty = sum(sorted, x => x.e.qty);
  const totalVal = sum(sorted, x => x.total);

  const rows = sorted.map(({ e, matName, total }) => `
    <tr>
      <td>${dt(e.date)}</td>
      <td>${esc(matName)}</td>
      <td class="r">${num(e.qty)}</td>
      <td class="r">${brl(total)}</td>
      <td>${esc(e.supplier || '—')}</td>
      <td>${e.paid ? '<span class="badge pos">Pago</span>' : '<span class="badge neg">A pagar</span>'}</td>
      <td class="act">
        <button class="e" onclick="editEntry('${e.id}')">Editar</button>
        <button class="x" onclick="delEntry('${e.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar entrada / compra de material' : 'Entrada / Compra de material'}</h2>
      <div class="grid">
        <div><label>Data</label><input id="ed" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div><label>Material</label><select id="em" onchange="onEntryMatChange()">${matOptions(editing ? editing.mid : '')}</select></div>
        <div><label>Quantidade</label><input id="eq" type="number" min="0" step="any" value="${editing ? editing.qty : ''}" oninput="prevEntry()"></div>
        <div><label>Valor unitário (R$)</label><input id="eu" type="number" min="0" step="0.01" value="${editing ? editing.unit : ''}" oninput="prevEntry()"></div>
        <div><label>Frete / extras (R$)</label><input id="ex" type="number" min="0" step="0.01" value="${editing ? (editing.extra ?? 0) : 0}" oninput="prevEntry()"></div>
        <div><label>Fornecedor</label><input id="es" value="${esc(supplierVal)}"></div>
        <div><label>Pago?</label><select id="ey" onchange="syncDue('ey','ev')"><option value="1"${!editing || editing.paid ? ' selected' : ''}>Sim</option><option value="0"${editing && !editing.paid ? ' selected' : ''}>Não</option></select></div>
        <div><label>Vencimento</label><input id="ev" type="date" value="${editing && !editing.paid ? esc(editing.due || '') : ''}"></div>
      </div>
      <div class="prev" id="pe"></div>
      <div class="form-actions">
        <button class="p" onclick="addEntry()">${editing ? 'Salvar alterações' : 'Registrar entrada'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('entradas')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar()}
    <div class="card tw" tabindex="0" role="region" aria-label="Compras e entradas de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('entradas', 'date', 'Data')}
            ${sortTh('entradas', 'mat', 'Material')}
            ${sortTh('entradas', 'qty', 'Qtd', 'r')}
            ${sortTh('entradas', 'total', 'Gasto total', 'r')}
            ${sortTh('entradas', 'supplier', 'Fornecedor')}
            ${sortTh('entradas', 'paid', 'Status')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(7, 'Nenhuma entrada no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="2">Total (${sorted.length} ${sorted.length === 1 ? 'entrada' : 'entradas'})</td>
              <td class="r">${num(totalQty)}</td>
              <td class="r">${brl(totalVal)}</td>
              <td colspan="3"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
```

- [ ] **Step 2: Validar sintaxe JS**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
```
Expected: Código de saída `0`.

---

### Task 5: Prévia em tempo real em `Consumo`, confirmação ao excluir, ordenação e `<tfoot>` em `Consumo` e `Perda de material` (`app.js`)

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\app.js` (blocos `CONSUMO NA FÁBRICA` e `PERDA DE MATERIAL DA FÁBRICA`)

**Interfaces:**
- Consumes: `periodBar()`, `searchBar()`, `sortTh()`, `sortRows()`, `emptyRow()`, `filterText()`, `mat()`, `matStats()`, `mname()`, `sum()`, `brl()`, `num()`, `dt()`, `esc()`.
- Produces: `prevConsumption()` (`#pc`), `delConsumption(id)` e `delLoss(id)` com `confirm()`, e views `consumo()` e `perdas()` com ordenação e `<tfoot>`.

- [ ] **Step 1: Atualizar o bloco `/* CONSUMO NA FÁBRICA */` com `prevConsumption()`, `confirm()`, ordenação e `<tfoot>`**

Substituir o bloco `/* CONSUMO NA FÁBRICA */` em `app.js`:

```js
/* CONSUMO NA FÁBRICA */
function prevConsumption() {
  const el = $('#pc');
  if (!el) return;
  const mid = val('cm');
  const qty = nval('cq');
  const m = mat(mid);
  if (!m) { el.innerHTML = ''; return; }
  const st = matStats(mid);
  const est = qty * st.avgCost;
  const rem = st.stock - qty;
  el.innerHTML = `Custo médio: <span>${brl(st.avgCost)}/${esc(m.unit)}</span> · Custo estimado: <b>${brl(est)}</b> · Saldo restante: <strong class="${rem < 0 ? 'neg' : 'pos'}">${num(rem)} ${esc(m.unit)}</strong>`;
}

function addConsumption() {
  const mid = val('cm'), qty = nval('cq');
  if (!mid || qty <= 0) return msg('Selecione um material e informe quantidade maior que zero.');
  const st = matStats(mid);
  if (qty > st.stock) return msg(`Saldo insuficiente no estoque (disponível: ${num(st.stock)}).`);
  S.consumptions.unshift({
    id: uid(),
    date: val('cd') || today(),
    mid,
    qty,
    area: val('ca').trim() || 'Produção',
    cost: +(qty * st.avgCost).toFixed(2)
  });
  save();
  render();
}

function delConsumption(id) {
  if (!confirm('Excluir este registro de consumo?')) return;
  S.consumptions = S.consumptions.filter(c => c.id !== id);
  save();
  render();
}

function consumo() {
  if (!S.materials.length) return '<div class="card empty">Cadastre um material primeiro na aba Materiais e planilha.</div>';

  const list = fc()
    .map(c => ({
      c,
      matName: mname(c.mid),
      search: [dt(c.date), mname(c.mid), c.area, num(c.qty), brl(c.cost)]
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'consumo', {
    date: x => x.c.date,
    mat: x => x.matName,
    area: x => x.c.area || '',
    qty: x => Number(x.c.qty) || 0,
    cost: x => Number(x.c.cost) || 0
  });

  const totalQty = sum(sorted, x => x.c.qty);
  const totalCost = sum(sorted, x => x.c.cost);

  const rows = sorted.map(({ c, matName }) => `
    <tr>
      <td>${dt(c.date)}</td>
      <td>${esc(matName)}</td>
      <td>${esc(c.area)}</td>
      <td class="r">${num(c.qty)}</td>
      <td class="r">${brl(c.cost)}</td>
      <td class="act"><button class="x" onclick="delConsumption('${c.id}')">Excluir</button></td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="card fc">
      <h2>Consumo de material (saída para produção)</h2>
      <div class="grid">
        <div><label>Data</label><input id="cd" type="date" value="${today()}"></div>
        <div><label>Material</label><select id="cm" onchange="prevConsumption()">${matOptions()}</select></div>
        <div><label>Quantidade consumida</label><input id="cq" type="number" min="0" step="any" oninput="prevConsumption()"></div>
        <div><label>Setor / Linha</label><input id="ca" placeholder="Ex: Linha 01, Montagem"></div>
      </div>
      <div class="prev" id="pc"></div>
      <button class="p" onclick="addConsumption()">Registrar consumo</button>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar()}
    <div class="card tw" tabindex="0" role="region" aria-label="Consumo de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('consumo', 'date', 'Data')}
            ${sortTh('consumo', 'mat', 'Material')}
            ${sortTh('consumo', 'area', 'Setor / Linha')}
            ${sortTh('consumo', 'qty', 'Qtd', 'r')}
            ${sortTh('consumo', 'cost', 'Custo', 'r')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(6, 'Nenhum consumo no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3">Total (${sorted.length} ${sorted.length === 1 ? 'registro' : 'registros'})</td>
              <td class="r">${num(totalQty)}</td>
              <td class="r">${brl(totalCost)}</td>
              <td></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
```

- [ ] **Step 2: Atualizar o bloco `/* PERDA DE MATERIAL DA FÁBRICA */` com `confirm()`, `<b class="neg">`, ordenação e `<tfoot>`**

Substituir o bloco `/* PERDA DE MATERIAL DA FÁBRICA */` em `app.js`:

```js
/* PERDA DE MATERIAL DA FÁBRICA */
function prevLoss() {
  const el = $('#pl');
  if (!el) return;
  const mid = val('lm');
  const qty = nval('lq');
  const m = mat(mid);
  if (!m) return;
  const st = matStats(mid);
  const est = qty * st.avgCost;
  el.innerHTML = `Custo médio do material: <span>${brl(st.avgCost)}/${esc(m.unit)}</span> · Prejuízo estimado: <b class="neg">${brl(est)}</b>`;
}

function addLoss() {
  const mid = val('lm'), qty = nval('lq');
  if (!mid || qty <= 0) return msg('Selecione um material e informe quantidade maior que zero.');
  const st = matStats(mid);
  if (qty > st.stock) return msg(`Saldo insuficiente no estoque (disponível: ${num(st.stock)}).`);
  S.losses.unshift({
    id: uid(),
    date: val('ld') || today(),
    mid,
    qty,
    area: val('la').trim() || 'Produção',
    reason: val('lr').trim() || 'Refugo / Quebra / Avaria',
    cost: +(qty * st.avgCost).toFixed(2)
  });
  save();
  render();
}

function delLoss(id) {
  if (!confirm('Excluir este registro de perda?')) return;
  S.losses = S.losses.filter(l => l.id !== id);
  save();
  render();
}

function perdas() {
  if (!S.materials.length) return '<div class="card empty">Cadastre um material primeiro na aba Materiais e planilha.</div>';

  const list = fl()
    .map(l => ({
      l,
      matName: mname(l.mid),
      search: [dt(l.date), mname(l.mid), l.area, num(l.qty), brl(l.cost), l.reason]
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'perdas', {
    date: x => x.l.date,
    mat: x => x.matName,
    area: x => x.l.area || '',
    qty: x => Number(x.l.qty) || 0,
    cost: x => Number(x.l.cost) || 0,
    reason: x => x.l.reason || ''
  });

  const totalQty = sum(sorted, x => x.l.qty);
  const totalCost = sum(sorted, x => x.l.cost);

  const rows = sorted.map(({ l, matName }) => `
    <tr>
      <td>${dt(l.date)}</td>
      <td>${esc(matName)}</td>
      <td>${esc(l.area)}</td>
      <td class="r">${num(l.qty)}</td>
      <td class="r"><span class="neg">${brl(l.cost)}</span></td>
      <td>${esc(l.reason)}</td>
      <td class="act"><button class="x" onclick="delLoss('${l.id}')">Excluir</button></td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="card fc">
      <h2>Registrar perda de material da fábrica</h2>
      <div class="grid">
        <div><label>Data</label><input id="ld" type="date" value="${today()}"></div>
        <div><label>Material</label><select id="lm" onchange="prevLoss()">${matOptions()}</select></div>
        <div><label>Quantidade perdida</label><input id="lq" type="number" min="0" step="any" oninput="prevLoss()"></div>
        <div><label>Setor / Linha</label><input id="la" placeholder="Ex: Corte, Estoque, Montagem"></div>
        <div><label>Motivo da perda</label><input id="lr" placeholder="Ex: Refugo, avaria, oxidação"></div>
      </div>
      <div class="prev" id="pl"></div>
      <button class="p" onclick="addLoss()">Registrar perda</button>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar()}
    <div class="card tw" tabindex="0" role="region" aria-label="Perdas de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('perdas', 'date', 'Data')}
            ${sortTh('perdas', 'mat', 'Material')}
            ${sortTh('perdas', 'area', 'Setor')}
            ${sortTh('perdas', 'qty', 'Qtd', 'r')}
            ${sortTh('perdas', 'cost', 'Gasto / Perda (R$)', 'r')}
            ${sortTh('perdas', 'reason', 'Motivo')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(7, 'Nenhuma perda de material no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3">Total (${sorted.length} ${sorted.length === 1 ? 'perda' : 'perdas'})</td>
              <td class="r">${num(totalQty)}</td>
              <td class="r"><span class="neg">${brl(totalCost)}</span></td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
```

- [ ] **Step 3: Validar sintaxe JS**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
```
Expected: Código de saída `0`.

---

### Task 6: Melhorias em `Gastos gerais` e `Materiais e planilha` (`app.js`)

**Files:**
- Modify: `c:\Users\luizm\Desktop\miguel\app.js` (blocos `GASTOS GERAIS DA FÁBRICA` e `MATERIAIS E EXPORTAÇÃO PARA PLANILHA`)

**Interfaces:**
- Consumes: `EDIT`, `cancelEdit()`, `syncDue()`, `periodBar()`, `searchBar()`, `sortTh()`, `sortRows()`, `emptyRow()`, `filterText()`, `sum()`, `brl()`, `num()`, `dt()`, `esc()`.
- Produces: `editExpense(id)`, `editMat(id)`, `addExpense()` e `addMat()` com suporte a edição, `delExpense(id)` e `delMat(id)` com `confirm()`, `despesas()` com `searchBar()`, `syncDue()`, ordenação e `<tfoot>`, e `cadastros()` com edição e ordenação.

- [ ] **Step 1: Atualizar o bloco `/* GASTOS GERAIS DA FÁBRICA */`**

Substituir o bloco `/* GASTOS GERAIS DA FÁBRICA */` em `app.js`:

```js
/* GASTOS GERAIS DA FÁBRICA */
const EXPENSE_CATS = ['Energia (Fábrica)', 'Manutenção', 'Água', 'Aluguel / Galpão', 'Outros gastos'];

function editExpense(id) {
  EDIT.despesas = id;
  render();
  scrollTo(0, 0);
}

function addExpense() {
  const desc = val('xd').trim(), v = nval('xv');
  if (!desc || v <= 0) return msg('Informe descrição e valor maior que zero.');
  const paid = val('xy') === '1';
  const payload = {
    date: val('xt') || today(),
    cat: val('xc'),
    desc,
    val: v,
    paid,
    due: paid ? '' : val('xe')
  };

  if (EDIT.despesas) {
    const idx = S.expenses.findIndex(x => x.id === EDIT.despesas);
    if (idx !== -1) S.expenses[idx] = { ...S.expenses[idx], ...payload };
    EDIT.despesas = null;
    save('Alterações salvas');
    return render();
  }

  S.expenses.unshift({ id: uid(), ...payload });
  save();
  render();
}

function delExpense(id) {
  if (!confirm('Excluir este gasto geral?')) return;
  S.expenses = S.expenses.filter(x => x.id !== id);
  if (EDIT.despesas === id) EDIT.despesas = null;
  save();
  render();
}

function despesas() {
  const editing = EDIT.despesas ? S.expenses.find(x => x.id === EDIT.despesas) : null;
  const cats = editing && !EXPENSE_CATS.includes(editing.cat) ? [editing.cat, ...EXPENSE_CATS] : EXPENSE_CATS;

  const list = fx()
    .map(x => ({
      x,
      search: [dt(x.date), x.cat, x.desc, brl(x.val), x.paid ? 'Pago' : 'A pagar']
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'despesas', {
    date: a => a.x.date,
    cat: a => a.x.cat || '',
    desc: a => a.x.desc || '',
    val: a => Number(a.x.val) || 0,
    paid: a => (a.x.paid ? 1 : 0)
  });

  const totalVal = sum(sorted, a => a.x.val);

  const rows = sorted.map(({ x }) => `
    <tr>
      <td>${dt(x.date)}</td>
      <td>${esc(x.cat)}</td>
      <td>${esc(x.desc)}</td>
      <td class="r">${brl(x.val)}</td>
      <td>${x.paid ? '<span class="badge pos">Pago</span>' : '<span class="badge neg">A pagar</span>'}</td>
      <td class="act">
        <button class="e" onclick="editExpense('${x.id}')">Editar</button>
        <button class="x" onclick="delExpense('${x.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar gasto operacional / geral' : 'Novo gasto operacional / geral'}</h2>
      <div class="grid">
        <div><label>Categoria</label><select id="xc">${cats.map(c => `<option${editing && editing.cat === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
        <div><label>Descrição</label><input id="xd" value="${editing ? esc(editing.desc) : ''}"></div>
        <div><label>Valor (R$)</label><input id="xv" type="number" min="0" step="0.01" value="${editing ? editing.val : ''}"></div>
        <div><label>Data</label><input id="xt" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div><label>Pago?</label><select id="xy" onchange="syncDue('xy','xe')"><option value="1"${!editing || editing.paid ? ' selected' : ''}>Sim</option><option value="0"${editing && !editing.paid ? ' selected' : ''}>Não</option></select></div>
        <div><label>Vencimento</label><input id="xe" type="date" value="${editing && !editing.paid ? esc(editing.due || '') : ''}"></div>
      </div>
      <div class="form-actions">
        <button class="p" onclick="addExpense()">${editing ? 'Salvar alterações' : 'Registrar gasto'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('despesas')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar('Buscar gasto, categoria ou descrição...')}
    <div class="card tw" tabindex="0" role="region" aria-label="Gastos gerais da fábrica">
      <table>
        <thead>
          <tr>
            ${sortTh('despesas', 'date', 'Data')}
            ${sortTh('despesas', 'cat', 'Categoria')}
            ${sortTh('despesas', 'desc', 'Descrição')}
            ${sortTh('despesas', 'val', 'Valor', 'r')}
            ${sortTh('despesas', 'paid', 'Status')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(6, 'Nenhum gasto no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3">Total (${sorted.length} ${sorted.length === 1 ? 'gasto' : 'gastos'})</td>
              <td class="r">${brl(totalVal)}</td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
```

- [ ] **Step 2: Atualizar `addMat()`, `delMat()`, adicionar `editMat()` e atualizar `cadastros()` com edição e ordenação**

Em `c:\Users\luizm\Desktop\miguel\app.js`, substituir `addMat`, `delMat` e `cadastros` (preservando `downloadFile`, `exportCsv`, `exportJson`, `importJson`):

```js
/* MATERIAIS E EXPORTAÇÃO PARA PLANILHA */
function editMat(id) {
  EDIT.cadastros = id;
  render();
  scrollTo(0, 0);
}

function addMat() {
  const name = val('mn').trim();
  if (!name) return msg('Informe o nome do material.');
  const payload = {
    name,
    cat: val('mc').trim(),
    unit: val('mu').trim() || 'un',
    min: nval('mm'),
    supplier: val('mf').trim()
  };

  if (EDIT.cadastros) {
    const idx = S.materials.findIndex(m => m.id === EDIT.cadastros);
    if (idx !== -1) S.materials[idx] = { ...S.materials[idx], ...payload };
    EDIT.cadastros = null;
    save('Alterações salvas');
    return render();
  }

  S.materials.push({ id: uid(), ...payload });
  save();
  render();
}

function delMat(id) {
  const hasMov = S.entries.some(e => e.mid === id) || S.consumptions.some(c => c.mid === id) || S.losses.some(l => l.mid === id);
  if (hasMov) return alert('Material possui movimentações (compras, consumo ou perdas).');
  if (!confirm('Excluir este material cadastrado?')) return;
  S.materials = S.materials.filter(m => m.id !== id);
  if (EDIT.cadastros === id) EDIT.cadastros = null;
  save();
  render();
}
```

E substituir `cadastros()`:

```js
function cadastros() {
  const editing = EDIT.cadastros ? S.materials.find(m => m.id === EDIT.cadastros) : null;

  const sorted = sortRows(S.materials, 'cadastros', {
    name: m => m.name,
    cat: m => m.cat || '',
    unit: m => m.unit || '',
    min: m => Number(m.min) || 0,
    supplier: m => m.supplier || ''
  });

  return `
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar material / insumo' : 'Cadastrar material / insumo'}</h2>
      <div class="grid">
        <div><label>Nome do material</label><input id="mn" value="${editing ? esc(editing.name) : ''}"></div>
        <div><label>Categoria</label><input id="mc" value="${editing ? esc(editing.cat || '') : ''}" placeholder="Ex: Matéria-prima, Insumo"></div>
        <div><label>Unidade</label><input id="mu" value="${editing ? esc(editing.unit) : 'un'}" placeholder="kg, L, m, un"></div>
        <div><label>Estoque mínimo</label><input id="mm" type="number" min="0" step="any" value="${editing ? (editing.min ?? 0) : 0}"></div>
        <div><label>Fornecedor principal</label><input id="mf" value="${editing ? esc(editing.supplier || '') : ''}"></div>
      </div>
      <div class="form-actions">
        <button class="p" onclick="addMat()">${editing ? 'Salvar alterações' : 'Salvar material'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('cadastros')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    <div class="card tw" tabindex="0" role="region" aria-label="Materiais cadastrados">
      <table>
        <thead>
          <tr>
            ${sortTh('cadastros', 'name', 'Material')}
            ${sortTh('cadastros', 'cat', 'Categoria')}
            ${sortTh('cadastros', 'unit', 'Unid.')}
            ${sortTh('cadastros', 'min', 'Estoque mín.', 'r')}
            ${sortTh('cadastros', 'supplier', 'Fornecedor')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${sorted.map(m => `
            <tr>
              <td>${esc(m.name)}</td>
              <td>${esc(m.cat || '—')}</td>
              <td>${esc(m.unit)}</td>
              <td class="r">${num(m.min)}</td>
              <td>${esc(m.supplier || '—')}</td>
              <td class="act">
                <button class="e" onclick="editMat('${m.id}')">Editar</button>
                <button class="x" onclick="delMat('${m.id}')">Excluir</button>
              </td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="empty">Nenhum material cadastrado.</td></tr>'}
        </tbody>
      </table>
    </div>
    <div class="card">
      <h2>Exportar planilha (CSV) e backup</h2>
      <div class="backup-grid">
        <div class="backup-col">
          <h3>Exportar dados</h3>
          <div class="bar">
            <button class="p" onclick="exportCsv()">${icon('csv')} Exportar planilha (CSV / Excel)</button>
            <button class="s" onclick="exportJson()">Exportar backup (JSON)</button>
          </div>
        </div>
        <div class="backup-col">
          <h3>Importar backup</h3>
          <label for="imp-json">Selecionar arquivo JSON</label>
          <input id="imp-json" type="file" accept=".json" onchange="importJson(this)">
        </div>
      </div>
    </div>
  `;
}
```

- [ ] **Step 3: Validar sintaxe JS**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
```
Expected: Código de saída `0`.

---

### Task 7: Verificação automatizada de contratos e validação funcional no navegador

**Files:**
- Verify: `c:\Users\luizm\Desktop\miguel\index.html`, `c:\Users\luizm\Desktop\miguel\style.css`, `c:\Users\luizm\Desktop\miguel\app.js`

- [ ] **Step 1: Validar sintaxe e contratos de todas as funções/IDs requeridos**

Run:
```powershell
node --check c:\Users\luizm\Desktop\miguel\app.js
Select-String -Path c:\Users\luizm\Desktop\miguel\index.html,c:\Users\luizm\Desktop\miguel\app.js -Pattern 'theme-btn|cycleTheme|applyTheme|fabrica-gastos-theme|periodBar|setPeriod|clearFilters|onEntryMatChange|syncDue|prevEntry|prevConsumption|sortTh|toggleSort|dueStatus|<tfoot>'
```
Expected: `node --check` retorna `0` e `Select-String` confirma presença de todos os contratos e 6 ocorrências de `<tfoot>`.

- [ ] **Step 2: Checklist de validação funcional no navegador**

Abrir `index.html`, clicar em `Dados exemplo` e validar:
1. **Painel + Período**: barra de período no topo junto ao botão `Imprimir / Salvar PDF`; testar atalhos `Este mês`, `30 dias` e `Tudo` observando atualização dos KPIs.
2. **Tema manual**: clicar em `#theme-btn` alternando `Tema: Auto` -> `Tema: Claro` -> `Tema: Escuro` -> `Tema: Auto`, recarregar a página e confirmar persistência em `localStorage['fabrica-gastos-theme']`.
3. **Badges nas abas**: confirmar badge em âmbar em `Estoque materiais` (quando houver item abaixo do mínimo) e contador em `A pagar`.
4. **Busca em Gastos gerais + Limpar filtros**: digitar um termo inexistente em `Gastos gerais` (e nas demais abas com filtro) e clicar no botão inline `Limpar filtros`.
5. **Formulários inteligentes**:
   - Em `Compras / Entradas`: trocar material -> `Fornecedor` preenche automaticamente; digitar Qtd/Unit/Frete -> `#pe` atualiza total e custo efetivo; mudar `Pago?` para `Sim` -> `Vencimento` fica desabilitado; mudar para `Não` -> `Vencimento` habilita.
   - Em `Consumo`: digitar Qtd -> `#pc` mostra custo médio, custo estimado e saldo restante (em vermelho se negativo).
   - Em `Gastos gerais`: alternar `Pago?` bloqueia/desbloqueia `Vencimento`.
6. **Situação em A pagar e `<tfoot>`**: conferir badges `Vencida`, `Vence hoje`, `Em dia` e `Sem data` na coluna `Situação`, e confirmar rodapés `<tfoot>` nas 6 tabelas.
7. **Edição rápida e confirmação ao excluir**:
   - Editar registro em `Compras / Entradas` (testando também bloqueio de estoque negativo ao reduzir quantidade demais), `Gastos gerais` e `Materiais e planilha`; testar `Cancelar` e `Salvar alterações`.
   - Clicar em `Excluir` nas tabelas e confirmar que `confirm()` é exibido antes de remover.
8. **Ordenação por colunas**: clicar em cabeçalhos nas 7 tabelas verificando alternância `↕️` -> `↑` -> `↓` e ordenação correta de datas, números e textos.
