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
    { id: 'm1', name: 'PEBD Reciclado Granulado (Mesclado)', cat: 'Matéria-prima', unit: 'kg', min: 300, supplier: 'ReciclaSul Polímeros' },
    { id: 'm2', name: 'PEAD Recuperado Moído (Branco)', cat: 'Matéria-prima', unit: 'kg', min: 250, supplier: 'EcoPlast Recuperadora' },
    { id: 'm3', name: 'Plástico Triturado (Preto)', cat: 'Matéria-prima', unit: 'kg', min: 400, supplier: 'ReciclaSul Polímeros' },
    { id: 'm4', name: 'Material Separado por Cor (Aparas Limpas)', cat: 'Matéria-prima', unit: 'kg', min: 150, supplier: 'CoopRecicla Industrial' },
    { id: 'm5', name: 'Masterbatch Pigmento Preto / Branco', cat: 'Aditivos e Pigmentos', unit: 'kg', min: 30, supplier: 'MasterColor Brasil' },
    { id: 'm6', name: 'Fardo / Bobina de Embalagem', cat: 'Embalagem', unit: 'un', min: 150, supplier: 'EmbaPlast Industrial' }
  ],
  entries: [
    { id: 'e1', date: '2026-11-04', mid: 'm1', qty: 1200, unit: 5.3, extra: 240, supplier: 'ReciclaSul Polímeros', paid: true, due: '2026-11-14' },
    { id: 'e2', date: '2026-11-07', mid: 'm2', qty: 800, unit: 6.1, extra: 160, supplier: 'EcoPlast Recuperadora', paid: true, due: '2026-11-17' },
    { id: 'e3', date: '2026-11-10', mid: 'm3', qty: 1500, unit: 3.7, extra: 300, supplier: 'ReciclaSul Polímeros', paid: false, due: '2026-12-01' },
    { id: 'e4', date: '2026-11-13', mid: 'm4', qty: 500, unit: 4.4, extra: 100, supplier: 'CoopRecicla Industrial', paid: true, due: '2026-11-23' },
    { id: 'e5', date: '2026-11-15', mid: 'm5', qty: 80, unit: 18, extra: 40, supplier: 'MasterColor Brasil', paid: true, due: '2026-11-25' },
    { id: 'e6', date: '2026-11-18', mid: 'm6', qty: 500, unit: 2.3, extra: 50, supplier: 'EmbaPlast Industrial', paid: false, due: '2026-12-10' }
  ],
  consumptions: [
    { id: 'c1', date: '2026-11-16', mid: 'm1', qty: 620, area: 'Extrusão 01 - Sacolas', cost: +(620 * 5.5).toFixed(2) },
    { id: 'c2', date: '2026-11-19', mid: 'm2', qty: 480, area: 'Extrusão 01 - Sacolas', cost: +(480 * 6.3).toFixed(2) },
    { id: 'c3', date: '2026-11-21', mid: 'm3', qty: 980, area: 'Extrusão 02 - Sacos de Lixo', cost: +(980 * 3.9).toFixed(2) },
    { id: 'c4', date: '2026-11-23', mid: 'm4', qty: 310, area: 'Corte e Solda 01', cost: +(310 * 4.6).toFixed(2) },
    { id: 'c5', date: '2026-11-26', mid: 'm5', qty: 54, area: 'Extrusão 02 - Sacos de Lixo', cost: +(54 * 18.5).toFixed(2) },
    { id: 'c6', date: '2026-11-28', mid: 'm6', qty: 320, area: 'Expedição / Enfardamento', cost: +(320 * 2.4).toFixed(2) },
    { id: 'c7', date: '2026-12-01', mid: 'm1', qty: 310, area: 'Corte e Solda 02', cost: +(310 * 5.5).toFixed(2) }
  ],
  losses: [
    { id: 'l1', date: '2026-11-18', mid: 'm1', qty: 45, area: 'Extrusão 01 - Sacolas', kind: 'reaproveitavel', reason: 'Aparas de refile (reprocessamento)', cost: +(45 * 5.5).toFixed(2) },
    { id: 'l2', date: '2026-11-22', mid: 'm3', qty: 70, area: 'Extrusão 02 - Sacos de Lixo', kind: 'reaproveitavel', reason: 'Borra de extrusão / partida de máquina', cost: +(70 * 3.9).toFixed(2) },
    { id: 'l3', date: '2026-11-25', mid: 'm4', qty: 25, area: 'Corte e Solda 01', kind: 'reaproveitavel', reason: 'Refugo de corte e solda (reaproveitável)', cost: +(25 * 4.6).toFixed(2) },
    { id: 'l4', date: '2026-12-01', mid: 'm2', qty: 20, area: 'Corte e Solda 02', kind: 'definitiva', reason: 'Material contaminado / queimado (perda definitiva)', cost: +(20 * 6.3).toFixed(2) }
  ],
  productions: [
    { id: 'p1', date: '2026-11-16', product: 'Sacola 40 × 50 cm (Mesclado)', unit: 'pct', area: 'Extrusão 01 - Sacolas', qty: 560, goal: 500, note: 'Lote PEBD reciclado mesclado' },
    { id: 'p2', date: '2026-11-19', product: 'Sacola 30 × 40 cm (Branco)', unit: 'pct', area: 'Extrusão 01 - Sacolas', qty: 420, goal: 400, note: 'Alta demanda supermercados' },
    { id: 'p3', date: '2026-11-21', product: 'Saco de Lixo 100 L (75 × 105 cm)', unit: 'pct', area: 'Extrusão 02 - Sacos de Lixo', qty: 340, goal: 300, note: 'Reforçado' },
    { id: 'p4', date: '2026-11-22', product: 'Saco de Lixo 50 L (63 × 80 cm)', unit: 'pct', area: 'Extrusão 02 - Sacos de Lixo', qty: 360, goal: 350, note: '' },
    { id: 'p5', date: '2026-11-23', product: 'Sacola 50 × 60 cm (Preto)', unit: 'pct', area: 'Corte e Solda 01', qty: 290, goal: 300, note: 'Ajuste de faca de corte' },
    { id: 'p6', date: '2026-11-25', product: 'Saco de Lixo 30 L (59 × 62 cm)', unit: 'pct', area: 'Corte e Solda 01', qty: 380, goal: 400, note: '' },
    { id: 'p7', date: '2026-11-28', product: 'Saco de Lixo 200 L (90 × 115 cm)', unit: 'pct', area: 'Expedição / Enfardamento', qty: 190, goal: 180, note: 'Fardos fechados' },
    { id: 'p8', date: '2026-12-01', product: 'Sacola 60 × 80 cm (Mesclado)', unit: 'pct', area: 'Corte e Solda 02', qty: 220, goal: 200, note: 'Produção do dia' },
    { id: 'p9', date: '2026-12-01', product: 'Saco de Lixo 15 L (39 × 58 cm)', unit: 'pct', area: 'Corte e Solda 02', qty: 340, goal: 350, note: '' }
  ],
  sales: [
    { id: 'v1', date: '2026-11-17', product: 'Sacola 40 × 50 cm (Mesclado)', unit: 'pct', qty: 480, unitPrice: 14.5, discount: 0, customer: 'Supermercado Bom Preço', paid: true, due: '2026-11-24', note: '' },
    { id: 'v2', date: '2026-11-20', product: 'Sacola 30 × 40 cm (Branco)', unit: 'pct', qty: 360, unitPrice: 11.5, discount: 140, customer: 'Rede Atacado Central', paid: true, due: '', note: 'Desconto volume' },
    { id: 'v3', date: '2026-11-22', product: 'Saco de Lixo 100 L (75 × 105 cm)', unit: 'pct', qty: 280, unitPrice: 22, discount: 0, customer: 'Condomínio Parque Verde', paid: false, due: '2026-12-01', note: 'Entrega programada' },
    { id: 'v4', date: '2026-11-25', product: 'Sacola 50 × 60 cm (Preto)', unit: 'pct', qty: 250, unitPrice: 16, discount: 100, customer: 'Distribuidora Vale Sul', paid: true, due: '', note: '' },
    { id: 'v5', date: '2026-11-28', product: 'Saco de Lixo 200 L (90 × 115 cm)', unit: 'pct', qty: 160, unitPrice: 32, discount: 120, customer: 'Limpadora Paulista', paid: false, due: '2026-12-12', note: 'Faturamento 15 dias' },
    { id: 'v6', date: '2026-12-01', product: 'Saco de Lixo 50 L (63 × 80 cm)', unit: 'pct', qty: 300, unitPrice: 17.5, discount: 0, customer: 'Supermercado Bom Preço', paid: true, due: '', note: 'Pedido reposição' },
    { id: 'v7', date: '2026-12-01', product: 'Sacola 60 × 80 cm (Mesclado)', unit: 'pct', qty: 180, unitPrice: 19, discount: 0, customer: 'Rede Atacado Central', paid: false, due: '2026-12-15', note: 'Pedido do dia' }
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
    { id: 'x1', date: '2026-11-05', cat: 'Energia (Fábrica)', desc: 'Energia trifásica — extrusoras e corte/solda', val: 4200, paid: true, due: '2026-11-15' },
    { id: 'x2', date: '2026-11-10', cat: 'Aluguel / Galpão', desc: 'Aluguel do galpão industrial', val: 3200, paid: true, due: '2026-11-12' },
    { id: 'x3', date: '2026-11-16', cat: 'Manutenção', desc: 'Troca de resistência e lâmina de corte/solda', val: 780, paid: false, due: '2026-11-29' },
    { id: 'x4', date: '2026-11-24', cat: 'Água', desc: 'Água de lavagem e resfriamento', val: 640, paid: true, due: '2026-11-30' },
    { id: 'x5', date: '2026-12-01', cat: 'Transporte / Frete', desc: 'Frete de entregas semanais', val: 690, paid: false, due: '2026-12-08' }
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
