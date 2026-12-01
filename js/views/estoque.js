/* ESTOQUE E CADASTRO DE MATERIAIS */
function editMat(id) {
  EDIT.estoque = id;
  render();
  scrollTo(0, 0);
}

function addMat() {
  const name = val('mn').trim();
  if (!name) return msg('Informe o nome do material.');
  const payload = {
    name,
    cat: val('mc').trim(),
    unit: val('mu').trim() || 'un',
    min: nval('mm'),
    supplier: val('mf').trim()
  };

  if (EDIT.estoque) {
    const idx = S.materials.findIndex(m => m.id === EDIT.estoque);
    if (idx !== -1) S.materials[idx] = { ...S.materials[idx], ...payload };
    EDIT.estoque = null;
    save('Alterações salvas');
    return render();
  }

  S.materials.push({ id: uid(), ...payload });
  save();
  render();
}

function delMat(id) {
  const hasMov = S.entries.some(e => e.mid === id) || S.consumptions.some(c => c.mid === id) || S.losses.some(l => l.mid === id);
  if (hasMov) return alert('Material possui movimentações (compras, consumo ou perdas).');
  if (!confirm('Excluir este material cadastrado?')) return;
  S.materials = S.materials.filter(m => m.id !== id);
  if (EDIT.estoque === id) EDIT.estoque = null;
  save();
  render();
}

function estoque() {
  const editing = EDIT.estoque ? S.materials.find(m => m.id === EDIT.estoque) : null;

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
      <td data-label="Material" class="card-title">${esc(m.name)}</td>
      <td data-label="Categoria">${esc(m.cat || '—')}</td>
      <td data-label="Saldo atual" class="r"><b>${num(st.stock)}</b> ${esc(m.unit)}</td>
      <td data-label="Perda acum." class="r">${num(st.lostQty)}</td>
      <td data-label="Custo médio" class="r">${brl(st.avgCost)}</td>
      <td data-label="Valor estoque" class="r">${brl(st.stockValue)}</td>
      <td data-label="Status">${isLow ? '<span class="badge neg">Baixo</span>' : '<span class="badge pos">OK</span>'}</td>
      <td class="act">
        <button class="e" onclick="editMat('${m.id}')">Editar</button>
        <button class="x" onclick="delMat('${m.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar material / insumo' : 'Cadastrar material / insumo'}</h2>
      <div class="grid">
        <div><label>Nome do material</label><input id="mn" value="${editing ? esc(editing.name) : ''}"></div>
        <div><label>Categoria</label><input id="mc" value="${editing ? esc(editing.cat || '') : ''}" placeholder="Ex: Matéria-prima, Aditivos e Pigmentos, Embalagem"></div>
        <div><label>Unidade</label><input id="mu" value="${editing ? esc(editing.unit) : 'kg'}" placeholder="kg, un, fardo, rolo"></div>
        <div><label>Estoque mínimo</label><input id="mm" type="number" min="0" step="any" value="${editing ? (editing.min ?? 0) : 0}"></div>
        <div><label>Fornecedor principal</label><input id="mf" value="${editing ? esc(editing.supplier || '') : ''}"></div>
      </div>
      <div class="form-actions">
        <button class="p" onclick="addMat()">${editing ? 'Salvar alterações' : 'Salvar material'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('estoque')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar('Buscar material ou categoria...')}
    ${mobileSort('estoque', [
      ['', 'Padrão'],
      ['name:1', 'Material (A–Z)'],
      ['name:-1', 'Material (Z–A)'],
      ['stock:-1', 'Saldo atual (maior)'],
      ['stock:1', 'Saldo atual (menor)'],
      ['stockValue:-1', 'Valor estoque (maior)'],
      ['status:1', 'Status (Baixo primeiro)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Estoque de materiais">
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
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(8, 'Nenhum material cadastrado.', false)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="5" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'material' : 'materiais'})</td>
              <td data-label="Valor total" class="r">${brl(totalValue)}</td>
              <td colspan="2" class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
