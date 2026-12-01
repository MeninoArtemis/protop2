const TABS = [
  ['painel', 'Painel'],
  ['estoque', 'Estoque materiais'],
  ['entradas', 'Compras / Entradas'],
  ['consumo', 'Consumo'],
  ['perdas', 'Perda de material'],
  ['producao', 'Produção'],
  ['vendas', 'Vendas'],
  ['despesas', 'Gastos gerais'],
  ['contas', 'A pagar'],
  ['cadastros', 'Cadastros e planilha']
];

function go(t) {
  tab = t;
  Q = '';
  resetEdits();
  render();
  scrollTo(0, 0);
}

const VIEWS = { painel, estoque, entradas, consumo, perdas, producao, vendas, despesas, contas, cadastros };

function render() {
  const active = document.activeElement;
  const keepSearch = active && active.id === 'q-search';
  const selStart = keepSearch ? active.selectionStart : null;
  const selEnd = keepSearch ? active.selectionEnd : null;

  const lowCount = S.materials.filter(m => (Number(m.min) || 0) > 0 && matStats(m.id).stock <= Number(m.min)).length;
  const openSalesCount = S.sales.filter(v => !v.paid).length;
  const openBillsCount = S.entries.filter(e => !e.paid).length + S.expenses.filter(x => !x.paid).length;

  $('#nav').innerHTML = TABS
    .map(([k, l]) => {
      let badge = '';
      if (k === 'estoque' && lowCount > 0) badge = `<span class="tab-badge warn" title="${lowCount} abaixo do mínimo">${lowCount}</span>`;
      if (k === 'vendas' && openSalesCount > 0) badge = `<span class="tab-badge warn" title="${openSalesCount} a receber">${openSalesCount}</span>`;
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

applyTheme();
render();
