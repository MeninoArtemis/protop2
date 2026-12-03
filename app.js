const TABS = [
  ['painel', 'Painel'],
  ['estoque', 'Estoque materiais'],
  ['entradas', 'Compras / Entradas'],
  ['consumo', 'Consumo'],
  ['perdas', 'Aparas e perdas'],
  ['producao', 'Produção'],
  ['vendas', 'Vendas'],
  ['despesas', 'Gastos gerais'],
  ['creditos', 'Crédito de sócio'],
  ['contas', 'Caixa e contas'],
  ['cadastros', 'Planilha e backup'],
  ['auditoria', 'Histórico']
];

let NAV_OPEN = false;

function syncNavToggle() {
  const wrap = $('#nav-wrap');
  const btn = $('#nav-toggle');
  if (wrap) wrap.classList.toggle('open', NAV_OPEN);
  if (btn) {
    btn.setAttribute('aria-expanded', NAV_OPEN ? 'true' : 'false');
    const ico = btn.querySelector('.nav-toggle-ico');
    if (ico) ico.textContent = NAV_OPEN ? '✕' : '☰';
  }
}

function toggleNav() {
  NAV_OPEN = !NAV_OPEN;
  syncNavToggle();
}

function go(t) {
  tab = t;
  Q = '';
  NAV_OPEN = false;
  resetEdits();
  render();
  scrollTo(0, 0);
}

const VIEWS = { painel, estoque, entradas, consumo, perdas, producao, vendas, despesas, creditos, contas, cadastros, auditoria };

function render() {
  const active = document.activeElement;
  const keepSearch = active && active.id === 'q-search';
  const selStart = keepSearch ? active.selectionStart : null;
  const selEnd = keepSearch ? active.selectionEnd : null;

  const lowCount = S.materials.filter(m => (Number(m.min) || 0) > 0 && matStats(m.id).stock <= Number(m.min)).length;
  const openSalesCount = S.sales.filter(v => !v.paid).length;
  const openBillsCount = S.entries.filter(e => !e.paid).length + S.expenses.filter(x => !x.paid).length;

  const activeTab = TABS.find(([k]) => k === tab) || TABS[0];
  const badgeFor = k => {
    if (k === 'estoque' && lowCount > 0) return `<span class="tab-badge warn" title="${lowCount} abaixo do mínimo">${lowCount}</span>`;
    if (k === 'vendas' && openSalesCount > 0) return `<span class="tab-badge warn" title="${openSalesCount} a receber">${openSalesCount}</span>`;
    if (k === 'contas' && openBillsCount > 0) return `<span class="tab-badge neg" title="${openBillsCount} em aberto">${openBillsCount}</span>`;
    return '';
  };

  const navToggle = $('#nav-toggle');
  if (navToggle) {
    navToggle.innerHTML = `<span class="nav-toggle-lbl"><span class="nav-toggle-cap">Menu:</span> <strong>${activeTab[1]}</strong>${badgeFor(activeTab[0])}</span><span class="nav-toggle-ico" aria-hidden="true">${NAV_OPEN ? '✕' : '☰'}</span>`;
  }

  $('#nav').innerHTML = TABS
    .map(([k, l]) => `<button type="button" class="${k === tab ? 'on' : ''}"${k === tab ? ' aria-current="page"' : ''} onclick="go('${k}')">${l}${badgeFor(k)}</button>`)
    .join('');

  syncNavToggle();

  $('#view').innerHTML = VIEWS[tab]();
  $('#view').setAttribute('aria-label', activeTab[1]);
  document.querySelectorAll('#view label:not([for])').forEach((label, index) => {
    const control = label.nextElementSibling;
    if (!control || !control.matches('input, select, textarea')) return;
    if (!control.id) control.id = `view-field-${index}`;
    label.htmlFor = control.id;
  });
  if (!$('#cs').textContent) $('#cs').textContent = 'LocalStorage ativo';
  if (tab === 'entradas') {
    if (typeof prevEntry === 'function') prevEntry();
    syncDue('ey', 'ev');
  }
  if (tab === 'consumo' && typeof prevConsumption === 'function') prevConsumption();
  if (tab === 'perdas') prevLoss();
  if (tab === 'producao') prevProduction();
  if (tab === 'vendas') {
    if (typeof prevSale === 'function') prevSale();
    syncDue('vy', 'vv');
  }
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

startFrontend();
