/* FLUXO DE CAIXA, CONTAS A PAGAR E A RECEBER */
function togglePaid(kind, id) {
  const list = kind === 'e' ? S.entries : kind === 's' ? S.sales : S.expenses;
  const item = list.find(i => i.id === id);
  if (!item) return;
  item.paid = !item.paid;
  if (item.paid) item.due = '';
  save();
  render();
}

function contas() {
  const matchesPeriod = date => (!P.from || date >= P.from) && (!P.to || date <= P.to);
  const openItems = [
    ...S.entries.filter(e => !e.paid).map(e => ({ kind: 'e', flow: 'out', id: e.id, date: e.date, due: e.due || '', desc: `Compra de material: ${mname(e.mid)} (${e.supplier || 'sem fornecedor'})`, v: entryTotal(e) })),
    ...S.expenses.filter(x => !x.paid).map(x => ({ kind: 'x', flow: 'out', id: x.id, date: x.date, due: x.due || '', desc: `${expKind(x) === 'investimento' ? 'Investimento' : 'Gasto'} (${x.cat}): ${x.desc}`, v: Number(x.val) || 0 })),
    ...S.sales.filter(v => !v.paid).map(v => ({ kind: 's', flow: 'in', id: v.id, date: v.date, due: v.due || '', desc: `Venda: ${v.product} (${v.customer || 'sem cliente'})`, v: saleTotal(v) }))
  ].filter(row => matchesPeriod(row.due || row.date))
    .map(row => ({ ...row, st: dueStatus(row.due), search: [row.desc, row.flow === 'in' ? 'a receber cliente venda' : 'a pagar fornecedor despesa', row.st.label, row.due].join(' ') }));
  const raw = openItems.filter(row => CASH_FLOW_FILTER === 'all' || row.flow === CASH_FLOW_FILTER)
    .filter(row => filterText([row.search]));

  const sorted = sortRows(raw, 'contas', {
    due: r => r.due || r.date || '9999-99-99',
    status: r => r.st.rank,
    desc: r => r.desc,
    v: r => r.v
  });
  const totalDue = sum(openItems.filter(r => r.flow === 'out'), r => r.v);
  const totalReceivable = sum(openItems.filter(r => r.flow === 'in'), r => r.v);
  const overdue = openItems.filter(r => r.st.rank === 0).length;

  return `
    ${periodBar()}
    <div class="kpi-grid cash-kpis">
      <div class="kpi"><small>Saídas previstas</small><b class="neg">${brl(totalDue)}</b><span class="sub">Contas ainda não pagas</span></div>
      <div class="kpi"><small>Entradas previstas</small><b class="pos">${brl(totalReceivable)}</b><span class="sub">Vendas ainda não recebidas</span></div>
      <div class="kpi"><small>Saldo previsto</small><b class="${totalReceivable - totalDue >= 0 ? 'pos' : 'neg'}">${brl(totalReceivable - totalDue)}</b><span class="sub">Entradas menos saídas em aberto</span></div>
    </div>
    ${overdue ? `<div class="alert-card" role="alert"><div class="alert-head">${icon('alert')}<span>${overdue} ${overdue === 1 ? 'lançamento vencido' : 'lançamentos vencidos'}</span></div></div>` : ''}
    <div class="bar flow-filters" role="group" aria-label="Filtrar fluxo de caixa">
      <button type="button" class="${CASH_FLOW_FILTER === 'all' ? 'p' : 's'}" aria-pressed="${CASH_FLOW_FILTER === 'all'}" onclick="CASH_FLOW_FILTER='all';render()">Tudo</button>
      <button type="button" class="${CASH_FLOW_FILTER === 'out' ? 'p' : 's'}" aria-pressed="${CASH_FLOW_FILTER === 'out'}" onclick="CASH_FLOW_FILTER='out';render()">A pagar</button>
      <button type="button" class="${CASH_FLOW_FILTER === 'in' ? 'p' : 's'}" aria-pressed="${CASH_FLOW_FILTER === 'in'}" onclick="CASH_FLOW_FILTER='in';render()">A receber</button>
    </div>
    ${searchBar('Buscar cliente, fornecedor ou descrição...')}
    ${mobileSort('contas', [
      ['due:1', 'Vencimento (mais próximo)'],
      ['due:-1', 'Vencimento (mais distante)'],
      ['status:1', 'Situação (vencidas primeiro)'],
      ['v:-1', 'Valor (maior)'],
      ['desc:1', 'Descrição (A–Z)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Fluxo de caixa e contas em aberto">
      <table>
        <thead><tr>
          ${sortTh('contas', 'due', 'Vencimento')}
          ${sortTh('contas', 'status', 'Situação')}
          ${sortTh('contas', 'desc', 'Descrição')}
          <th scope="col">Tipo</th>
          ${sortTh('contas', 'v', 'Valor', 'r')}
          <th scope="col" class="act"></th>
        </tr></thead>
        <tbody>
          ${sorted.map(r => `
            <tr>
              <td data-label="Vencimento">${dt(r.due || r.date)}</td>
              <td data-label="Situação"><span class="badge ${r.st.cls}">${r.st.label}</span></td>
              <td data-label="Descrição" class="card-title">${esc(r.desc)}</td>
              <td data-label="Tipo"><span class="badge ${r.flow === 'in' ? 'pos' : 'neg'}">${r.flow === 'in' ? 'Entrada' : 'Saída'}</span></td>
              <td data-label="Valor" class="r"><b class="${r.flow === 'in' ? 'pos' : 'neg'}">${brl(r.v)}</b></td>
              <td class="act"><button class="s" onclick="togglePaid('${r.kind}','${r.id}')">${r.flow === 'in' ? 'Marcar recebido' : 'Marcar pago'}</button></td>
            </tr>
          `).join('') || emptyRow(6, 'Nenhum lançamento em aberto para este filtro.', true)}
        </tbody>
        ${sorted.length ? `<tfoot><tr>
          <td colspan="4" class="tfoot-title">Saldo líquido previsto</td>
          <td data-label="Saldo líquido" class="r"><b class="${totalReceivable - totalDue >= 0 ? 'pos' : 'neg'}">${brl(totalReceivable - totalDue)}</b></td>
          <td class="tfoot-spacer"></td>
        </tr></tfoot>` : ''}
      </table>
    </div>
  `;
}
