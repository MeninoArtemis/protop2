/* GASTOS GERAIS DA FÁBRICA */
const EXPENSE_CATS = ['Energia (Fábrica)', 'Manutenção', 'Água', 'Aluguel / Galpão', 'Transporte / Frete', 'Outros gastos'];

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
