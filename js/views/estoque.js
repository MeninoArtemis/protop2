/* ESTOQUE DE MATERIAIS */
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
