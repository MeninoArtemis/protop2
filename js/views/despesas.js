/* GASTOS GERAIS DA FÁBRICA E INVESTIMENTOS */
const EXPENSE_CATS = ['Energia (Fábrica)', 'Manutenção', 'Água', 'Aluguel / Galpão', 'Transporte / Frete', 'Equipamentos / Máquinas', 'Reforma / Estrutura', 'Outros gastos'];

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
    kind: val('xk') === 'investimento' ? 'investimento' : 'operacional',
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
  const editingKind = editing ? expKind(editing) : 'operacional';
  const cats = editing && !EXPENSE_CATS.includes(editing.cat) ? [editing.cat, ...EXPENSE_CATS] : EXPENSE_CATS;

  const period = fx();
  const operacionais = period.filter(x => expKind(x) === 'operacional');
  const investimentos = period.filter(x => expKind(x) === 'investimento');
  const totalOp = sum(operacionais, x => x.val);
  const totalInv = sum(investimentos, x => x.val);

  const list = period
    .filter(x => EXPENSE_KIND_FILTER === 'all' || expKind(x) === EXPENSE_KIND_FILTER)
    .map(x => {
      const k = expKind(x);
      const kLabel = k === 'investimento' ? 'Investimento' : 'Operacional';
      return {
        x,
        k,
        kLabel,
        search: [dt(x.date), kLabel, x.cat, x.desc, brl(x.val), x.paid ? 'Pago' : 'A pagar']
      };
    })
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'despesas', {
    date: a => a.x.date,
    kind: a => a.kLabel,
    cat: a => a.x.cat || '',
    desc: a => a.x.desc || '',
    val: a => Number(a.x.val) || 0,
    paid: a => (a.x.paid ? 1 : 0)
  });

  const totalVal = sum(sorted, a => a.x.val);

  const rows = sorted.map(({ x, k, kLabel }) => `
    <tr>
      <td data-label="Data">${dt(x.date)}</td>
      <td data-label="Tipo"><span class="badge ${k === 'investimento' ? 'warn' : ''}">${kLabel}</span></td>
      <td data-label="Categoria">${esc(x.cat)}</td>
      <td data-label="Descrição" class="card-title">${esc(x.desc)}</td>
      <td data-label="Valor" class="r">${brl(x.val)}</td>
      <td data-label="Status">${x.paid ? '<span class="badge pos">Pago</span>' : '<span class="badge neg">A pagar</span>'}</td>
      <td class="act">
        <button class="e" onclick="editExpense('${x.id}')">Editar</button>
        <button class="x" onclick="delExpense('${x.id}')">Excluir</button>
      </td>
    </tr>
  `);

  const filterBar = `
    <div class="bar">
      <span>Tipo:</span>
      <button class="${EXPENSE_KIND_FILTER === 'all' ? 'p' : 's'}" onclick="EXPENSE_KIND_FILTER='all';render()">Todos (${period.length})</button>
      <button class="${EXPENSE_KIND_FILTER === 'operacional' ? 'p' : 's'}" onclick="EXPENSE_KIND_FILTER='operacional';render()">Operacionais (${operacionais.length})</button>
      <button class="${EXPENSE_KIND_FILTER === 'investimento' ? 'p' : 's'}" onclick="EXPENSE_KIND_FILTER='investimento';render()">Investimentos (${investimentos.length})</button>
    </div>
  `;

  return `
    ${periodBar()}
    <div class="kpi-grid">
      <div class="kpi"><small>Gastos operacionais</small><b>${brl(totalOp)}</b><span class="sub">${operacionais.length} ${operacionais.length === 1 ? 'registro' : 'registros'}</span></div>
      <div class="kpi"><small>Investimentos</small><b class="warn">${brl(totalInv)}</b><span class="sub">${investimentos.length} ${investimentos.length === 1 ? 'registro' : 'registros'}</span></div>
      <div class="kpi"><small>Total no período</small><b>${brl(totalOp + totalInv)}</b><span class="sub">${period.length} ${period.length === 1 ? 'gasto' : 'gastos'}</span></div>
    </div>
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar gasto ou investimento' : 'Novo gasto ou investimento'}</h2>
      <div class="grid">
        <div>
          <label>Tipo</label>
          <select id="xk">
            <option value="operacional"${editingKind === 'operacional' ? ' selected' : ''}>Gasto operacional</option>
            <option value="investimento"${editingKind === 'investimento' ? ' selected' : ''}>Investimento</option>
          </select>
        </div>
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
    ${filterBar}
    ${searchBar('Buscar gasto, categoria ou descrição...')}
    ${mobileSort('despesas', [
      ['', 'Padrão (mais recentes)'],
      ['date:-1', 'Data (mais recente)'],
      ['date:1', 'Data (mais antiga)'],
      ['kind:1', 'Tipo (A–Z)'],
      ['cat:1', 'Categoria (A–Z)'],
      ['val:-1', 'Valor (maior)'],
      ['paid:1', 'Status (A pagar primeiro)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Gastos gerais e investimentos da fábrica">
      <table>
        <thead>
          <tr>
            ${sortTh('despesas', 'date', 'Data')}
            ${sortTh('despesas', 'kind', 'Tipo')}
            ${sortTh('despesas', 'cat', 'Categoria')}
            ${sortTh('despesas', 'desc', 'Descrição')}
            ${sortTh('despesas', 'val', 'Valor', 'r')}
            ${sortTh('despesas', 'paid', 'Status')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(7, 'Nenhum gasto no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="4" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'gasto' : 'gastos'})</td>
              <td data-label="Valor total" class="r">${brl(totalVal)}</td>
              <td colspan="2" class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
