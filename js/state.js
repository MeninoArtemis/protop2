const KEY = 'fabrica-gastos-v1';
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

const emptyState = () => ({
  materials: [],
  entries: [],
  consumptions: [],
  losses: [],
  productions: [],
  sales: [],
  products: [],
  expenses: [],
  partnerCredits: []
});

let S = emptyState();
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && Array.isArray(saved.materials)) S = { ...emptyState(), ...saved };
} catch (_) {}

let tab = 'painel';
let P = { from: '', to: '' };
let Q = '';
let EDIT = { entradas: null, consumo: null, perdas: null, producao: null, vendas: null, produtos: null, despesas: null, creditos: null, estoque: null };
let EXPENSE_KIND_FILTER = 'all';
let PROD_LINE_FILTER = 'all';
let SORT = { contas: { key: 'due', dir: 1 } };
let CASH_FLOW_FILTER = 'all';
let AUDIT_ENTITY_FILTER = '';
let AUDIT_LOGS_DATA = [];
let AUDIT_LOGS_QUERY = '';

function resetEdits() {
  EDIT = { entradas: null, consumo: null, perdas: null, producao: null, vendas: null, produtos: null, despesas: null, creditos: null, estoque: null };
}

function cancelEdit(scope) {
  EDIT[scope] = null;
  render();
}
