/* COMPRAS / ENTRADAS */
function prevEntry() {
  const el = $('#pe');
  if (!el) return;
  const m = mat(val('em'));
  if (!m) { el.innerHTML = ''; return; }
  const qty = nval('eq');
  const unit = nval('eu');
  const extra = nval('ex');
  const total = qty * unit + extra;
  const eff = qty > 0 ? total / qty : 0;
  el.innerHTML = `Total da compra: <b>${brl(total)}</b> · Custo efetivo unitário: <span>${brl(eff)}/${esc(m.unit)}</span>`;
}

function onEntryMatChange() {
  const m = mat(val('em'));
  const sup = $('#es');
  if (sup && m) sup.value = m.supplier || '';
  prevEntry();
}

function editEntry(id) {
  EDIT.entradas = id;
  render();
  scrollTo(0, 0);
}

function addEntry() {
  const mid = val('em'), qty = nval('eq'), unit = nval('eu');
  if (!mid || qty <= 0) return msg('Selecione um material e informe quantidade maior que zero.');
  const paid = val('ey') === '1';
  const payload = {
    date: val('ed') || today(),
    mid,
    qty,
    unit,
    extra: nval('ex'),
    supplier: val('es').trim(),
    paid,
    due: paid ? '' : val('ev')
  };

  if (EDIT.entradas) {
    const idx = S.entries.findIndex(e => e.id === EDIT.entradas);
    if (idx === -1) {
      EDIT.entradas = null;
      return render();
    }
    const prev = S.entries[idx];
    S.entries[idx] = { ...prev, ...payload };
    if (S.materials.some(m => matStats(m.id).stock < 0)) {
      S.entries[idx] = prev;
      return msg('Não é possível salvar: o estoque de algum material ficaria negativo.');
    }
    EDIT.entradas = null;
    save('Alterações salvas');
    return render();
  }

  S.entries.unshift({ id: uid(), ...payload });
  save();
  render();
}

function delEntry(id) {
  if (!confirm('Excluir esta entrada de material?')) return;
  const old = S.entries;
  S.entries = S.entries.filter(e => e.id !== id);
  if (S.materials.some(m => matStats(m.id).stock < 0)) {
    S.entries = old;
    return alert('Não é possível excluir: o estoque de algum material ficaria negativo.');
  }
  if (EDIT.entradas === id) EDIT.entradas = null;
  save();
  render();
}

function entradas() {
  if (!S.materials.length) return '<div class="card empty">Cadastre um material primeiro na aba <strong>Estoque materiais</strong>.<div class="bar" style="justify-content:center;margin-top:12px"><button class="p" onclick="go(\'estoque\')">Ir para Estoque materiais</button></div></div>';

  const editing = EDIT.entradas ? S.entries.find(e => e.id === EDIT.entradas) : null;
  const defaultMat = editing ? mat(editing.mid) : S.materials[0];
  const supplierVal = editing ? (editing.supplier || '') : (defaultMat?.supplier || '');

  const list = fe()
    .map(e => ({
      e,
      matName: mname(e.mid),
      total: entryTotal(e),
      search: [dt(e.date), mname(e.mid), num(e.qty), brl(entryTotal(e)), e.supplier || '—', e.paid ? 'Pago' : 'A pagar']
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'entradas', {
    date: x => x.e.date,
    mat: x => x.matName,
    qty: x => Number(x.e.qty) || 0,
    total: x => x.total,
    supplier: x => x.e.supplier || '',
    paid: x => (x.e.paid ? 1 : 0)
  });

  const totalQty = sum(sorted, x => x.e.qty);
  const totalVal = sum(sorted, x => x.total);

  const rows = sorted.map(({ e, matName, total }) => `
    <tr>
      <td data-label="Data">${dt(e.date)}</td>
      <td data-label="Material" class="card-title">${esc(matName)}</td>
      <td data-label="Qtd" class="r">${num(e.qty)}</td>
      <td data-label="Gasto total" class="r">${brl(total)}</td>
      <td data-label="Fornecedor">${esc(e.supplier || '—')}</td>
      <td data-label="Status">${e.paid ? '<span class="badge pos">Pago</span>' : '<span class="badge neg">A pagar</span>'}</td>
      <td class="act">
        <button class="e" onclick="editEntry('${e.id}')">Editar</button>
        <button class="x" onclick="delEntry('${e.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar entrada / compra de material' : 'Entrada / Compra de material'}</h2>
      <div class="grid">
        <div><label>Data</label><input id="ed" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div class="span2"><label>Material</label><select id="em" onchange="onEntryMatChange()">${matOptions(editing ? editing.mid : '')}</select></div>
        <div><label>Quantidade</label><input id="eq" type="number" min="0" step="any" value="${editing ? editing.qty : ''}" oninput="prevEntry()"></div>
        <div><label>Valor unitário (R$)</label><input id="eu" type="number" min="0" step="0.01" value="${editing ? editing.unit : ''}" oninput="prevEntry()"></div>
        <div><label>Frete / extras (R$)</label><input id="ex" type="number" min="0" step="0.01" value="${editing ? (editing.extra ?? 0) : 0}" oninput="prevEntry()"></div>
        <div><label>Fornecedor</label><input id="es" value="${esc(supplierVal)}"></div>
        <div><label>Pago?</label><select id="ey" onchange="syncDue('ey','ev')"><option value="1"${!editing || editing.paid ? ' selected' : ''}>Sim</option><option value="0"${editing && !editing.paid ? ' selected' : ''}>Não</option></select></div>
        <div><label>Vencimento</label><input id="ev" type="date" value="${editing && !editing.paid ? esc(editing.due || '') : ''}"></div>
      </div>
      <div class="prev" id="pe"></div>
      <div class="form-actions">
        <button class="p" onclick="addEntry()">${editing ? 'Salvar alterações' : 'Registrar entrada'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('entradas')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar()}
    ${mobileSort('entradas', [
      ['', 'Padrão (mais recentes)'],
      ['date:-1', 'Data (mais recente)'],
      ['date:1', 'Data (mais antiga)'],
      ['mat:1', 'Material (A–Z)'],
      ['mat:-1', 'Material (Z–A)'],
      ['qty:-1', 'Qtd (maior)'],
      ['qty:1', 'Qtd (menor)'],
      ['total:-1', 'Gasto total (maior)'],
      ['total:1', 'Gasto total (menor)'],
      ['supplier:1', 'Fornecedor (A–Z)'],
      ['paid:1', 'Status (A pagar primeiro)'],
      ['paid:-1', 'Status (Pago primeiro)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Compras e entradas de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('entradas', 'date', 'Data')}
            ${sortTh('entradas', 'mat', 'Material')}
            ${sortTh('entradas', 'qty', 'Qtd', 'r')}
            ${sortTh('entradas', 'total', 'Gasto total', 'r')}
            ${sortTh('entradas', 'supplier', 'Fornecedor')}
            ${sortTh('entradas', 'paid', 'Status')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(7, 'Nenhuma entrada no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="2" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'entrada' : 'entradas'})</td>
              <td data-label="Qtd total" class="r">${num(totalQty)}</td>
              <td data-label="Gasto total" class="r">${brl(totalVal)}</td>
              <td colspan="3" class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
