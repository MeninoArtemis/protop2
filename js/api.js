/* API connection and adapter between the prototype's Portuguese fields and API v2. */
const API_BASE_META = document.querySelector('meta[name="factory-api-base"]');
const localDevelopment = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const API_BASE = (API_BASE_META?.content || (localDevelopment ? 'http://localhost:3001/api/v1' : '/api/v1')).replace(/\/$/, '');
const API_TOKEN_KEY = 'fabrica-api-session';
let API_TOKEN = sessionStorage.getItem(API_TOKEN_KEY) || '';
let API_READY = false;
let API_USER = null;
let API_BASELINE = null;
let API_SYNC_QUEUE = Promise.resolve();
const API_IDS = Object.fromEntries([
  'materials', 'entries', 'consumptions', 'losses', 'products',
  'productions', 'sales', 'expenses', 'partnerCredits'
].map(key => [key, new Map()]));

const API_COLLECTIONS = [
  { key: 'materials', route: 'materials' },
  { key: 'products', route: 'products' },
  { key: 'entries', route: 'material-entries' },
  { key: 'consumptions', route: 'material-consumptions' },
  { key: 'losses', route: 'material-losses' },
  { key: 'productions', route: 'productions' },
  { key: 'sales', route: 'sales' },
  { key: 'expenses', route: 'expenses' },
  { key: 'partnerCredits', route: 'partner-credits' }
];

const cloneState = value => JSON.parse(JSON.stringify(value));
const apiDate = value => value || today();

async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (API_TOKEN) headers.set('Authorization', `Bearer ${API_TOKEN}`);
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const type = response.headers.get('content-type') || '';
  const body = type.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    const message = body && typeof body === 'object'
      ? (Array.isArray(body.message) ? body.message.join(', ') : body.message)
      : body;
    const error = new Error(message || `Falha na API (${response.status}).`);
    error.status = response.status;
    error.code = body?.code;
    throw error;
  }
  return body;
}

function setApiStatus(text) {
  const status = $('#cs');
  if (status) status.textContent = text;
}

function showLogin(errorText = '') {
  API_READY = false;
  $('#app-shell').hidden = true;
  const root = $('#auth-root');
  root.hidden = false;
  root.innerHTML = `
    <form class="auth-card" onsubmit="submitLogin(event)">
      <h1>Entrar na Gestão Fabrica</h1>
      <p>Acesse seus dados sincronizados com o servidor.</p>
      <label for="login-email">E-mail</label>
      <input id="login-email" name="email" type="email" autocomplete="username" required autofocus>
      <label for="login-password">Senha</label>
      <input id="login-password" name="password" type="password" autocomplete="current-password" required>
      <button class="p" type="submit">Entrar</button>
      <div class="auth-error" id="login-error" role="alert">${esc(errorText)}</div>
    </form>`;
}

async function submitLogin(event) {
  event.preventDefault();
  const button = event.currentTarget.querySelector('button[type="submit"]');
  const error = $('#login-error');
  button.disabled = true;
  button.textContent = 'Conectando…';
  error.textContent = '';
  try {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: val('login-email'), password: val('login-password') })
    });
    API_TOKEN = result.accessToken;
    sessionStorage.setItem(API_TOKEN_KEY, API_TOKEN);
    API_USER = result.user;
    await openAuthenticatedApp();
  } catch (err) {
    button.disabled = false;
    button.textContent = 'Entrar';
    error.textContent = err.message || 'Não foi possível conectar à API.';
  }
}

function apiRecordToLocal(key, item) {
  const id = item.id;
  API_IDS[key].set(id, id);
  switch (key) {
    case 'materials': return { id, name: item.name, cat: item.category || '', unit: item.unit, min: item.minStock, supplier: item.supplier || '' };
    case 'entries': return { id, date: item.date, mid: item.materialId, qty: item.quantity, unit: item.unitCost, extra: item.extraCost, supplier: item.supplier || '', paid: item.isPaid, due: item.dueDate || '' };
    case 'consumptions': return { id, date: item.date, mid: item.materialId, qty: item.quantity, area: item.area, cost: item.totalCost };
    case 'losses': return { id, date: item.date, mid: item.materialId, qty: item.quantity, area: item.area, kind: item.kind === 'RECYCLABLE' ? 'reaproveitavel' : 'definitiva', reason: item.reason, cost: item.totalCost };
    case 'products': return { id, name: item.name, unit: item.unit, goal: item.defaultGoal ?? 0 };
    case 'productions': return { id, date: item.date, line: item.line, product: item.productName, unit: item.unit, area: item.area, qty: item.quantity, goal: item.goal ?? 0, note: item.notes || '' };
    case 'sales': return { id, date: item.date, product: item.productName, unit: item.unit, qty: item.quantity, unitPrice: item.unitPrice, discount: item.discount, customer: item.customer || '', paid: item.isPaid, due: item.dueDate || '', note: item.notes || '' };
    case 'expenses': return { id, date: item.date, kind: item.kind === 'INVESTMENT' ? 'investimento' : 'operacional', cat: item.category, desc: item.description, val: item.amount, paid: item.isPaid, due: item.dueDate || '' };
    case 'partnerCredits': return { id, date: item.date, partner: item.partnerName, desc: item.description, val: item.amount };
    default: return { ...item };
  }
}

function localRecordToPayload(key, item) {
  switch (key) {
    case 'materials': return { name: item.name, category: item.cat || null, unit: item.unit || 'kg', minStock: Number(item.min) || 0, supplier: item.supplier || null };
    case 'entries': return { date: apiDate(item.date), materialId: item.mid, quantity: Number(item.qty), unitCost: Number(item.unit), extraCost: Number(item.extra) || 0, supplier: item.supplier || null, isPaid: Boolean(item.paid), dueDate: item.paid ? null : (item.due || null) };
    case 'consumptions': return { date: apiDate(item.date), materialId: item.mid, quantity: Number(item.qty), area: item.area || 'Produção' };
    case 'losses': return { date: apiDate(item.date), materialId: item.mid, quantity: Number(item.qty), area: item.area || 'Produção', kind: item.kind === 'reaproveitavel' ? 'RECYCLABLE' : 'DEFINITIVE', reason: item.reason || 'Refugo / Quebra / Avaria' };
    case 'products': return { name: item.name, unit: item.unit || 'un', defaultGoal: Number(item.goal) || 0 };
    case 'productions': return { date: apiDate(item.date), line: item.line || 'Linha 1', productName: item.product, unit: item.unit || 'un', area: item.area || 'Produção', quantity: Number(item.qty), goal: Number(item.goal) || 0, notes: item.note || null };
    case 'sales': return { date: apiDate(item.date), productName: item.product, unit: item.unit || 'un', quantity: Number(item.qty), unitPrice: Number(item.unitPrice), discount: Number(item.discount) || 0, customer: item.customer || null, isPaid: Boolean(item.paid), dueDate: item.paid ? null : (item.due || null), notes: item.note || null };
    case 'expenses': return { date: apiDate(item.date), kind: item.kind === 'investimento' ? 'INVESTMENT' : 'OPERATIONAL', category: item.cat || 'Outros gastos', description: item.desc, amount: Number(item.val), isPaid: Boolean(item.paid), dueDate: item.paid ? null : (item.due || null) };
    case 'partnerCredits': return { date: apiDate(item.date), partnerName: item.partner || 'Sócio', description: item.desc, amount: Number(item.val) };
    default: return {};
  }
}

async function loadApiState() {
  const state = emptyState();
  const results = await Promise.all(API_COLLECTIONS.map(({ route }) => apiRequest(`/${route}`)));
  for (let index = 0; index < API_COLLECTIONS.length; index += 1) {
    const { key } = API_COLLECTIONS[index];
    const result = results[index];
    const rows = Array.isArray(result) ? result : (result.items || []);
    state[key] = rows.map(item => apiRecordToLocal(key, item));
  }
  return state;
}

async function openAuthenticatedApp() {
  await apiRequest('/auth/me');
  for (const map of Object.values(API_IDS)) map.clear();
  S = await loadApiState();
  API_BASELINE = cloneState(S);
  API_READY = true;
  $('#auth-root').innerHTML = '';
  $('#auth-root').hidden = true;
  $('#app-shell').hidden = false;
  $('#user-label').textContent = API_USER?.name || API_USER?.email || '';
  setApiStatus('API conectada');
  applyTheme();
  render();
}

async function startFrontend() {
  applyTheme();
  if (!API_TOKEN) {
    showLogin();
    return;
  }
  try {
    const result = await apiRequest('/auth/me');
    API_USER = result.user;
    await openAuthenticatedApp();
  } catch (err) {
    if (err.status === 401) {
      API_TOKEN = '';
      sessionStorage.removeItem(API_TOKEN_KEY);
    }
    showLogin(err.status === 401 ? 'Sua sessão expirou. Entre novamente.' : `Falha ao conectar à API: ${err.message}`);
  }
}

async function logout() {
  try { await apiRequest('/auth/logout', { method: 'POST' }); } catch (_) {}
  API_TOKEN = '';
  API_USER = null;
  API_BASELINE = null;
  sessionStorage.removeItem(API_TOKEN_KEY);
  S = emptyState();
  showLogin();
}

function samePayload(key, left, right) {
  return JSON.stringify(localRecordToPayload(key, left)) === JSON.stringify(localRecordToPayload(key, right));
}

async function syncCollection(key, route, beforeRows, afterRows) {
  const before = new Map((beforeRows || []).map(item => [item.id, item]));
  const after = new Map((afterRows || []).map(item => [item.id, item]));

  for (const item of after.values()) {
    const old = before.get(item.id);
    const payload = localRecordToPayload(key, item);
    if (['entries', 'consumptions', 'losses'].includes(key)) {
      payload.materialId = API_IDS.materials.get(item.mid) || item.mid;
    }
    if (!old) {
      const created = await apiRequest(`/${route}`, { method: 'POST', body: JSON.stringify(payload) });
      API_IDS[key].set(item.id, created.id);
    } else if (!samePayload(key, old, item)) {
      const remoteId = API_IDS[key].get(item.id) || item.id;
      await apiRequest(`/${route}/${remoteId}`, { method: 'PATCH', body: JSON.stringify(payload) });
    }
  }

}

async function deleteRemovedCollection(key, route, beforeRows, afterRows) {
  const afterIds = new Set((afterRows || []).map(item => item.id));
  for (const item of beforeRows || []) {
    if (afterIds.has(item.id)) continue;
    const remoteId = API_IDS[key].get(item.id) || item.id;
    await apiRequest(`/${route}/${remoteId}`, { method: 'DELETE' });
    API_IDS[key].delete(item.id);
  }
}

function queueApiSave(label) {
  const target = cloneState(S);
  API_SYNC_QUEUE = API_SYNC_QUEUE.then(async () => {
    setApiStatus('Sincronizando…');
    for (const { key, route } of [...API_COLLECTIONS].reverse()) {
      await deleteRemovedCollection(key, route, API_BASELINE[key], target[key]);
    }
    for (const { key, route } of API_COLLECTIONS) {
      await syncCollection(key, route, API_BASELINE[key], target[key]);
    }
    API_BASELINE = target;
    setApiStatus(label === 'Salvo neste navegador' ? 'Salvo no servidor' : label);
  }).catch(async error => {
    if (error.status === 401) {
      await logout();
      return;
    }
    setApiStatus('Erro ao sincronizar');
    alert(`Não foi possível salvar no servidor. ${error.message}`);
    try {
      for (const map of Object.values(API_IDS)) map.clear();
      S = await loadApiState();
      API_BASELINE = cloneState(S);
      render();
    } catch (_) {}
  });
}

async function resetApiData() {
  try {
    await apiRequest('/backups/reset', { method: 'POST', body: JSON.stringify({ confirm: 'RESET_ALL_DATA' }) });
    S = emptyState();
    API_BASELINE = cloneState(S);
    for (const map of Object.values(API_IDS)) map.clear();
    setApiStatus('Dados apagados no servidor');
    render();
  } catch (error) {
    alert(`Não foi possível limpar os dados do servidor. ${error.message}`);
  }
}

async function importApiBackup(file) {
  try {
    const parsed = JSON.parse(await file.text());
    await apiRequest('/backups/import-json', { method: 'POST', body: JSON.stringify(parsed) });
    for (const map of Object.values(API_IDS)) map.clear();
    S = await loadApiState();
    API_BASELINE = cloneState(S);
    setApiStatus(`Backup importado: ${file.name}`);
    render();
    alert('Backup enviado ao servidor e carregado com sucesso.');
  } catch (error) {
    alert(`Não foi possível importar o backup. ${error.message}`);
  }
}

async function downloadApiBackup(format) {
  try {
    const content = await apiRequest(`/backups/export-${format}`);
    const filename = format === 'csv' ? `gastos-fabrica-${today()}.csv` : `backup-fabrica-${today()}.json`;
    const output = format === 'csv' ? content : JSON.stringify(content, null, 2);
    downloadFile(filename, output, format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json');
  } catch (error) {
    alert(`Não foi possível exportar os dados do servidor. ${error.message}`);
  }
}

async function migrateLocalData() {
  let legacy;
  try { legacy = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) {}
  if (!legacy || !Array.isArray(legacy.materials)) {
    return alert('Não encontrei um banco local válido neste navegador.');
  }
  if (!confirm('Isso substituirá os dados operacionais do servidor pelos dados deste navegador. Deseja continuar?')) return;
  try {
    await apiRequest('/backups/import-json', { method: 'POST', body: JSON.stringify(legacy) });
    for (const map of Object.values(API_IDS)) map.clear();
    S = await loadApiState();
    API_BASELINE = cloneState(S);
    setApiStatus('Dados deste navegador migrados');
    render();
    alert('Dados locais importados para o servidor.');
  } catch (error) {
    alert(`A migração não foi concluída. ${error.message}`);
  }
}
