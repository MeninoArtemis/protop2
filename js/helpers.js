const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = v => (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const num = v => (Number(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const isoDate = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => isoDate(new Date());
const dt = d => d ? d.split('-').reverse().join('/') : '—';
const val = id => $('#' + id)?.value ?? '';
const nval = id => parseFloat(val(id)) || 0;
const sum = (arr, fn) => arr.reduce((acc, item) => acc + (Number(fn(item)) || 0), 0);
const msg = (t, id = 'msg') => { const el = $('#' + id); if (el) el.textContent = t; };

const ICONS = {
  search: 'M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z',
  alert: 'M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16',
  print: 'M18,3H6V7H18M19,12A1,1 0 0,1 18,11A1,1 0 0,1 19,10A1,1 0 0,1 20,11A1,1 0 0,1 19,12M16,19H8V14H16M19,8H5A3,3 0 0,0 2,11V17H6V21H18V17H22V11A3,3 0 0,0 19,8Z',
  csv: 'M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20M10,19L12,15H9V10H15V15L13,19H10Z'
};

const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`;

let dbFileHandle = null;

async function writeDbFile() {
  if (!dbFileHandle) return false;
  try {
    const writable = await dbFileHandle.createWritable();
    await writable.write(JSON.stringify(S, null, 2));
    await writable.close();
    const el = $('#cs');
    if (el) el.textContent = `JSON: ${dbFileHandle.name}`;
    return true;
  } catch (_) {
    dbFileHandle = null;
    const el = $('#cs');
    if (el) el.textContent = 'Erro ao gravar JSON (salvo no navegador)';
    return false;
  }
}

function applyImportedState(parsed, label = 'Banco JSON carregado') {
  if (!parsed || !Array.isArray(parsed.materials)) {
    alert('JSON inválido para este sistema.');
    return false;
  }
  S = { ...emptyState(), ...parsed };
  resetEdits();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {}
  const el = $('#cs');
  if (el) el.textContent = label;
  render();
  return true;
}

async function connectJsonDb() {
  if (!window.showOpenFilePicker) {
    const fallback = $('#top-imp-json');
    if (fallback) { fallback.click(); return; }
    return alert('Seu navegador não suporta gravação direta em arquivo. Use "Importar backup (JSON)" na aba Planilha e backup.');
  }
  try {
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: 'Banco de dados JSON', accept: { 'application/json': ['.json'] } }],
      multiple: false
    });
    const file = await handle.getFile();
    const text = await file.text();
    const parsed = text.trim() ? JSON.parse(text) : emptyState();
    dbFileHandle = handle;
    applyImportedState(parsed, `JSON conectado: ${handle.name}`);
  } catch (err) {
    if (err && err.name !== 'AbortError') {
      alert('Não foi possível abrir o arquivo JSON.');
    }
  }
}

async function createJsonDb() {
  if (!window.showSaveFilePicker) {
    downloadFile(`banco-fabrica-${today()}.json`, JSON.stringify(S, null, 2), 'application/json');
    return;
  }
  try {
    const handle = await window.showSaveFilePicker({
      suggestedName: 'banco-fabrica.json',
      types: [{ description: 'Banco de dados JSON', accept: { 'application/json': ['.json'] } }]
    });
    dbFileHandle = handle;
    await writeDbFile();
    render();
  } catch (err) {
    if (err && err.name !== 'AbortError') {
      alert('Não foi possível criar o arquivo JSON.');
    }
  }
}

function save(label = 'Salvo neste navegador') {
  if (typeof API_READY !== 'undefined' && API_READY) {
    queueApiSave(label);
    return;
  }
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {}
  const el = $('#cs');
  if (el) el.textContent = dbFileHandle ? `Salvando em ${dbFileHandle.name}...` : label;
  if (dbFileHandle) writeDbFile();
}

function clearAll() {
  if (!confirm('Apagar todos os dados e voltar ao sistema zerado?')) return;
  if (typeof API_READY !== 'undefined' && API_READY) {
    if (!confirm('Esta ação apagará os dados operacionais compartilhados no servidor. Continuar?')) return;
    resetApiData();
    return;
  }
  S = emptyState();
  resetEdits();
  try { localStorage.removeItem(KEY); } catch (_) {}
  const el = $('#cs');
  if (el) el.textContent = dbFileHandle ? `JSON zerado: ${dbFileHandle.name}` : 'Sistema zerado';
  if (dbFileHandle) writeDbFile();
  render();
}

const mat = id => S.materials.find(m => m.id === id);
const mname = id => mat(id)?.name || '(removido)';
const entryTotal = e => (Number(e.qty) || 0) * (Number(e.unit) || 0) + (Number(e.extra) || 0);
const saleTotal = v => Math.max(0, (Number(v.qty) || 0) * (Number(v.unitPrice) || 0) - (Number(v.discount) || 0));

function matStats(mid) {
  let boughtQty = 0, boughtCost = 0, usedQty = 0, lostQty = 0;
  S.entries.forEach(e => {
    if (e.mid === mid) {
      boughtQty += Number(e.qty) || 0;
      boughtCost += entryTotal(e);
    }
  });
  S.consumptions.forEach(c => { if (c.mid === mid) usedQty += Number(c.qty) || 0; });
  S.losses.forEach(l => { if (l.mid === mid) lostQty += Number(l.qty) || 0; });

  const stock = boughtQty - usedQty - lostQty;
  const avgCost = boughtQty > 0 ? boughtCost / boughtQty : 0;
  return { stock, avgCost, stockValue: stock * avgCost, usedQty, lostQty };
}

function finishedStockStats() {
  const map = new Map();
  const ensure = (name, unit = 'pct') => {
    const label = String(name || '').trim();
    if (!label) return null;
    const key = label.toLowerCase();
    if (!map.has(key)) map.set(key, { name: label, unit: unit || 'pct', produced: 0, sold: 0 });
    return map.get(key);
  };
  S.products.forEach(p => ensure(p.name, p.unit || 'pct'));
  S.productions.forEach(p => {
    const row = ensure(p.product, p.unit || 'pct');
    if (row) {
      row.produced += Number(p.qty) || 0;
      if (p.unit) row.unit = p.unit;
    }
  });
  S.sales.forEach(v => {
    const row = ensure(v.product, v.unit || 'pct');
    if (row) row.sold += Number(v.qty) || 0;
  });
  return [...map.values()]
    .map(r => ({ ...r, stock: r.produced - r.sold }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

function finishedStockFor(productName) {
  const key = String(productName || '').trim().toLowerCase();
  if (!key) return null;
  return finishedStockStats().find(r => r.name.toLowerCase() === key) || null;
}

const inPeriod = d => (!P.from || d >= P.from) && (!P.to || d <= P.to);
const fe = () => S.entries.filter(x => inPeriod(x.date));
const fc = () => S.consumptions.filter(x => inPeriod(x.date));
const fl = () => S.losses.filter(x => inPeriod(x.date));
const fp = () => S.productions.filter(x => inPeriod(x.date));
const fv = () => S.sales.filter(x => inPeriod(x.date));
const fx = () => S.expenses.filter(x => inPeriod(x.date));
const fcr = () => (S.partnerCredits || []).filter(x => inPeriod(x.date));
const expKind = x => (x && x.kind === 'investimento' ? 'investimento' : 'operacional');
const prodLine = p => (p && p.line ? p.line : 'Sem linha');

const matOptions = (selectedId = '') => S.materials
  .map(m => `<option value="${m.id}"${m.id === selectedId ? ' selected' : ''}>${esc(m.name)} (saldo: ${num(matStats(m.id).stock)} ${esc(m.unit)})</option>`)
  .join('');

function topBars(items, getLabel, getVal, fmt = brl) {
  const map = {};
  items.forEach(x => {
    const k = getLabel(x) || '—';
    map[k] = (map[k] || 0) + (Number(getVal(x)) || 0);
  });
  const list = Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!list.length) return '<div class="empty">Sem dados no período.</div>';
  const max = Math.max(...list.map(([, v]) => Math.abs(v)), 1);
  return list.map(([label, v]) => `
    <div class="br">
      <span title="${esc(label)}">${esc(label)}</span>
      <span class="br-track"><i style="width:${(Math.abs(v) / max) * 100}%"></i></span>
      <b>${fmt(v)}</b>
    </div>
  `).join('');
}

const punit = p => p.unit || 'un';
const uniq = list => [...new Set(list.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
const datalist = (id, items) => `<datalist id="${id}">${items.map(i => `<option value="${esc(i)}"></option>`).join('')}</datalist>`;
const areaDatalist = () => datalist('dl-areas', uniq([...S.consumptions, ...S.losses, ...S.productions].map(x => x.area)));
const customerDatalist = () => datalist('dl-customers', uniq(S.sales.map(x => x.customer)));

function searchBar(placeholder = 'Buscar...') {
  return `<div class="bar"><div class="search-box">${icon('search')}<input id="q-search" type="search" placeholder="${esc(placeholder)}" value="${esc(Q)}" oninput="Q=this.value.toLowerCase();render()"></div></div>`;
}

function filterText(cells) {
  if (!Q) return true;
  return cells.join(' ').replace(/<[^>]+>/g, '').toLowerCase().includes(Q);
}

function setPeriod(preset) {
  const t = today();
  if (preset === 'month') {
    P = { from: t.slice(0, 8) + '01', to: t };
  } else if (preset === '30d') {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    P = { from: isoDate(d), to: t };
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

function setSort(table, spec) {
  if (!spec) {
    delete SORT[table];
  } else {
    const [key, dir] = spec.split(':');
    SORT[table] = { key, dir: Number(dir) || 1 };
  }
  render();
}

function mobileSort(table, options) {
  const cur = SORT[table] ? `${SORT[table].key}:${SORT[table].dir}` : '';
  return `
    <div class="mobile-sort">
      <label for="sort-${table}">Ordenar por</label>
      <select id="sort-${table}" onchange="setSort('${table}', this.value)">
        ${options.map(([v, l]) => `<option value="${v}"${cur === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}
      </select>
    </div>
  `;
}

function sortTh(table, key, label, cls = '') {
  const cur = SORT[table];
  const active = cur && cur.key === key;
  const ind = active ? (cur.dir === 1 ? '↑' : '↓') : '↕';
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
