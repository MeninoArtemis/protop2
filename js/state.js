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
  expenses: []
});

const demoState = () => ({
  materials: [
    { id: 'm1', name: 'PEBD Reciclado Granulado (Mesclado)', cat: 'Matéria-prima', unit: 'kg', min: 250, supplier: 'ReciclaSul Polímeros' },
    { id: 'm2', name: 'PEAD Recuperado Moído (Branco)', cat: 'Matéria-prima', unit: 'kg', min: 200, supplier: 'EcoPlast Recuperadora' },
    { id: 'm3', name: 'Plástico Triturado (Preto)', cat: 'Matéria-prima', unit: 'kg', min: 300, supplier: 'ReciclaSul Polímeros' },
    { id: 'm4', name: 'Masterbatch Pigmento Preto', cat: 'Aditivos e Pigmentos', unit: 'kg', min: 25, supplier: 'MasterColor Brasil' },
    { id: 'm5', name: 'Fardo / Bobina de Embalagem', cat: 'Embalagem', unit: 'un', min: 120, supplier: 'EmbaPlast Industrial' }
  ],
  entries: [
    { id: 'e1', date: '2026-11-05', mid: 'm1', qty: 800, unit: 5.4, extra: 160, supplier: 'ReciclaSul Polímeros', paid: true, due: '2026-11-15' },
    { id: 'e2', date: '2026-11-08', mid: 'm2', qty: 600, unit: 6.2, extra: 120, supplier: 'EcoPlast Recuperadora', paid: true, due: '2026-11-18' },
    { id: 'e3', date: '2026-11-12', mid: 'm3', qty: 1000, unit: 3.8, extra: 200, supplier: 'ReciclaSul Polímeros', paid: false, due: '2026-12-06' },
    { id: 'e4', date: '2026-11-14', mid: 'm4', qty: 60, unit: 18.5, extra: 30, supplier: 'MasterColor Brasil', paid: true, due: '2026-11-24' },
    { id: 'e5', date: '2026-11-16', mid: 'm5', qty: 350, unit: 2.4, extra: 35, supplier: 'EmbaPlast Industrial', paid: false, due: '2026-12-10' }
  ],
  consumptions: [
    { id: 'c1', date: '2026-11-18', mid: 'm1', qty: 520, area: 'Extrusão 01 - Sacolas', cost: +(520 * 5.6).toFixed(2) },
    { id: 'c2', date: '2026-11-20', mid: 'm2', qty: 360, area: 'Extrusão 01 - Sacolas', cost: +(360 * 6.4).toFixed(2) },
    { id: 'c3', date: '2026-11-22', mid: 'm3', qty: 620, area: 'Extrusão 02 - Sacos de Lixo', cost: +(620 * 4).toFixed(2) },
    { id: 'c4', date: '2026-11-23', mid: 'm4', qty: 38, area: 'Extrusão 02 - Sacos de Lixo', cost: +(38 * 19).toFixed(2) },
    { id: 'c5', date: '2026-11-27', mid: 'm5', qty: 210, area: 'Expedição / Enfardamento', cost: +(210 * 2.5).toFixed(2) }
  ],
  losses: [
    { id: 'l1', date: '2026-11-19', mid: 'm1', qty: 45, area: 'Extrusão 01 - Sacolas', reason: 'Aparas de filme (reprocessamento)', cost: +(45 * 5.6).toFixed(2) },
    { id: 'l2', date: '2026-11-24', mid: 'm3', qty: 60, area: 'Extrusão 02 - Sacos de Lixo', reason: 'Refugo de partida de máquina (reaproveitável)', cost: +(60 * 4).toFixed(2) },
    { id: 'l3', date: '2026-11-26', mid: 'm2', qty: 25, area: 'Corte e Solda 01', reason: 'Queima / contaminação (perda definitiva)', cost: +(25 * 6.4).toFixed(2) }
  ],
  productions: [
    { id: 'p1', date: '2026-11-18', product: 'Sacola 40 × 50 cm (Mesclado)', unit: 'pct', area: 'Extrusão 01 - Sacolas', qty: 520, goal: 500, note: 'Lote PEBD reciclado mesclado' },
    { id: 'p2', date: '2026-11-20', product: 'Sacola 30 × 40 cm (Branco)', unit: 'pct', area: 'Extrusão 01 - Sacolas', qty: 380, goal: 400, note: '' },
    { id: 'p3', date: '2026-11-22', product: 'Saco de Lixo 100 L (75 × 105 cm)', unit: 'pct', area: 'Extrusão 02 - Sacos de Lixo', qty: 310, goal: 300, note: 'Alta resistência' },
    { id: 'p4', date: '2026-11-23', product: 'Saco de Lixo 50 L (63 × 80 cm)', unit: 'pct', area: 'Extrusão 02 - Sacos de Lixo', qty: 340, goal: 350, note: '' },
    { id: 'p5', date: '2026-11-25', product: 'Sacola 50 × 60 cm (Preto)', unit: 'pct', area: 'Corte e Solda 01', qty: 290, goal: 300, note: '' },
    { id: 'p6', date: '2026-11-27', product: 'Saco de Lixo 200 L (90 × 115 cm)', unit: 'pct', area: 'Expedição / Enfardamento', qty: 180, goal: 180, note: 'Fardos fechados' }
  ],
  sales: [
    { id: 'v1', date: '2026-11-19', product: 'Sacola 40 × 50 cm (Mesclado)', unit: 'pct', qty: 450, unitPrice: 14.5, discount: 0, customer: 'Supermercado Bom Preço', paid: true, due: '2026-11-26', note: '' },
    { id: 'v2', date: '2026-11-21', product: 'Sacola 30 × 40 cm (Branco)', unit: 'pct', qty: 320, unitPrice: 11, discount: 120, customer: 'Rede Atacado Central', paid: true, due: '', note: 'Desconto volume' },
    { id: 'v3', date: '2026-11-24', product: 'Saco de Lixo 100 L (75 × 105 cm)', unit: 'pct', qty: 260, unitPrice: 22, discount: 0, customer: 'Condomínio Parque Verde', paid: false, due: '2026-12-08', note: 'Entrega programada' },
    { id: 'v4', date: '2026-11-28', product: 'Saco de Lixo 200 L (90 × 115 cm)', unit: 'pct', qty: 150, unitPrice: 32, discount: 150, customer: 'Limpadora Paulista', paid: false, due: '2026-12-12', note: 'Faturamento 15 dias' }
  ],
  products: [
    { id: 'g1', name: 'Sacola 30 × 40 cm (Branco)', unit: 'pct', goal: 400 },
    { id: 'g2', name: 'Sacola 40 × 50 cm (Mesclado)', unit: 'pct', goal: 500 },
    { id: 'g3', name: 'Sacola 50 × 60 cm (Preto)', unit: 'pct', goal: 300 },
    { id: 'g4', name: 'Sacola 60 × 80 cm (Mesclado)', unit: 'pct', goal: 200 },
    { id: 'g5', name: 'Saco de Lixo 15 L (39 × 58 cm)', unit: 'pct', goal: 350 },
    { id: 'g6', name: 'Saco de Lixo 30 L (59 × 62 cm)', unit: 'pct', goal: 400 },
    { id: 'g7', name: 'Saco de Lixo 50 L (63 × 80 cm)', unit: 'pct', goal: 350 },
    { id: 'g8', name: 'Saco de Lixo 100 L (75 × 105 cm)', unit: 'pct', goal: 300 },
    { id: 'g9', name: 'Saco de Lixo 200 L (90 × 115 cm)', unit: 'pct', goal: 180 }
  ],
  expenses: [
    { id: 'x1', date: '2026-11-05', cat: 'Energia (Fábrica)', desc: 'Energia trifásica — extrusoras e corte/solda', val: 3450, paid: true, due: '2026-11-15' },
    { id: 'x2', date: '2026-11-10', cat: 'Aluguel / Estrutura', desc: 'Aluguel do galpão industrial', val: 2800, paid: true, due: '2026-11-12' },
    { id: 'x3', date: '2026-11-16', cat: 'Manutenção', desc: 'Troca de resistência e lâmina de corte/solda', val: 680, paid: false, due: '2026-12-04' },
    { id: 'x4', date: '2026-11-25', cat: 'Frete / Transporte', desc: 'Frete de entrega regional', val: 540, paid: false, due: '2026-12-09' }
  ]
});

let S = emptyState();
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && Array.isArray(saved.materials)) S = { ...emptyState(), ...saved };
} catch (_) {}

let tab = 'painel';
let P = { from: '', to: '' };
let Q = '';
let EDIT = { entradas: null, consumo: null, perdas: null, producao: null, vendas: null, produtos: null, despesas: null, cadastros: null };
let SORT = { contas: { key: 'due', dir: 1 } };

function resetEdits() {
  EDIT = { entradas: null, consumo: null, perdas: null, producao: null, vendas: null, produtos: null, despesas: null, cadastros: null };
}

function cancelEdit(scope) {
  EDIT[scope] = null;
  render();
}
