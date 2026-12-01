/* MATERIAIS E EXPORTAÇÃO PARA PLANILHA */
function editMat(id) {
  EDIT.cadastros = id;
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

  if (EDIT.cadastros) {
    const idx = S.materials.findIndex(m => m.id === EDIT.cadastros);
    if (idx !== -1) S.materials[idx] = { ...S.materials[idx], ...payload };
    EDIT.cadastros = null;
    save('Alterações salvas');
    return render();
  }

  S.materials.push({ id: uid(), ...payload });
  save();
  render();
}

/* PRODUTOS (cadastro opcional: unidade e meta padrão) */
function editProduct(id) {
  EDIT.produtos = id;
  render();
  scrollTo(0, 0);
}

function addProduct() {
  const name = val('prn').trim();
  if (!name) return msg('Informe o nome do produto.', 'msg-prod');
  if (S.products.some(p => p.name.toLowerCase() === name.toLowerCase() && p.id !== EDIT.produtos)) {
    return msg('Já existe um produto com esse nome.', 'msg-prod');
  }
  const payload = { name, unit: val('pru').trim() || 'un', goal: nval('prg') };

  if (EDIT.produtos) {
    const idx = S.products.findIndex(p => p.id === EDIT.produtos);
    if (idx !== -1) {
      const oldName = S.products[idx].name;
      S.products[idx] = { ...S.products[idx], ...payload };
      if (oldName !== name) {
        S.productions.forEach(p => { if (p.product === oldName) p.product = name; });
        S.sales.forEach(v => { if (v.product === oldName) v.product = name; });
      }
    }
    EDIT.produtos = null;
    save('Alterações salvas');
    return render();
  }

  S.products.push({ id: uid(), ...payload });
  save();
  render();
}

function delProduct(id) {
  if (!confirm('Excluir este produto do cadastro? Os registros de produção já feitos são mantidos.')) return;
  S.products = S.products.filter(p => p.id !== id);
  if (EDIT.produtos === id) EDIT.produtos = null;
  save();
  render();
}

function delMat(id) {
  const hasMov = S.entries.some(e => e.mid === id) || S.consumptions.some(c => c.mid === id) || S.losses.some(l => l.mid === id);
  if (hasMov) return alert('Material possui movimentações (compras, consumo ou perdas).');
  if (!confirm('Excluir este material cadastrado?')) return;
  S.materials = S.materials.filter(m => m.id !== id);
  if (EDIT.cadastros === id) EDIT.cadastros = null;
  save();
  render();
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportCsv() {
  const fnum = n => (Number(n) || 0).toFixed(2).replace('.', ',');
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const rows = [
    ['Tipo', 'Data', 'Material / Descrição', 'Setor / Categoria / Motivo', 'Qtd', 'Unitário (R$)', 'Gasto / Valor (R$)', 'Fornecedor / Status']
  ];

  S.materials.forEach(m => {
    const st = matStats(m.id);
    rows.push(['Estoque Material', today(), m.name, m.cat || '', fnum(st.stock), fnum(st.avgCost), fnum(st.stockValue), m.supplier || '']);
  });

  S.entries.forEach(e => {
    rows.push(['Compra / Entrada', dt(e.date), mname(e.mid), 'Entrada de estoque', fnum(e.qty), fnum(e.unit), fnum(entryTotal(e)), `${e.supplier || '—'} (${e.paid ? 'Pago' : 'A pagar'})`]);
  });

  S.consumptions.forEach(c => {
    rows.push(['Consumo Fábrica', dt(c.date), mname(c.mid), c.area, fnum(c.qty), '', fnum(c.cost), 'Produção']);
  });

  S.losses.forEach(l => {
    const tipo = l.kind === 'reaproveitavel' ? 'Apara reaproveitável' : 'Perda definitiva';
    rows.push([tipo, dt(l.date), mname(l.mid), `${l.area} — ${l.reason}`, fnum(l.qty), '', fnum(l.cost), tipo]);
  });

  S.productions.forEach(p => {
    rows.push(['Produção', dt(p.date), p.product, p.area, fnum(p.qty), '', '', [punit(p), Number(p.goal) > 0 ? `Meta ${fnum(p.goal)}` : ''].filter(Boolean).join(' · ')]);
  });

  S.sales.forEach(v => {
    rows.push(['Venda', dt(v.date), v.product, punit(v), fnum(v.qty), fnum(v.unitPrice), fnum(saleTotal(v)), `${v.customer || '—'} (${v.paid ? 'Recebido' : 'A receber'})`]);
  });

  S.expenses.forEach(x => {
    rows.push(['Gasto Geral', dt(x.date), x.desc, x.cat, '', '', fnum(x.val), x.paid ? 'Pago' : 'A pagar']);
  });

  const csv = '\ufeff' + rows.map(r => r.map(q).join(';')).join('\n');
  downloadFile(`gastos-fabrica-${today()}.csv`, csv, 'text/csv;charset=utf-8;');
}

function exportJson() {
  downloadFile(`backup-fabrica-${today()}.json`, JSON.stringify(S, null, 2), 'application/json');
}

function importJson(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed.materials)) return alert('JSON inválido para este sistema.');
      S = { ...emptyState(), ...parsed };
      save('Backup importado');
      render();
    } catch (_) {
      alert('Erro ao ler o arquivo JSON.');
    }
    input.value = '';
  };
  reader.readAsText(file);
}

function cadastros() {
  const editing = EDIT.cadastros ? S.materials.find(m => m.id === EDIT.cadastros) : null;

  const sorted = sortRows(S.materials, 'cadastros', {
    name: m => m.name,
    cat: m => m.cat || '',
    unit: m => m.unit || '',
    min: m => Number(m.min) || 0,
    supplier: m => m.supplier || ''
  });

  const editingProd = EDIT.produtos ? S.products.find(p => p.id === EDIT.produtos) : null;
  const sortedProd = sortRows(S.products, 'produtos', {
    name: p => p.name,
    unit: p => p.unit || '',
    goal: p => Number(p.goal) || 0
  });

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
        ${editing ? `<button class="s" onclick="cancelEdit('cadastros')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    <div class="card tw" tabindex="0" role="region" aria-label="Materiais cadastrados">
      <table>
        <thead>
          <tr>
            ${sortTh('cadastros', 'name', 'Material')}
            ${sortTh('cadastros', 'cat', 'Categoria')}
            ${sortTh('cadastros', 'unit', 'Unid.')}
            ${sortTh('cadastros', 'min', 'Estoque mín.', 'r')}
            ${sortTh('cadastros', 'supplier', 'Fornecedor')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${sorted.map(m => `
            <tr>
              <td>${esc(m.name)}</td>
              <td>${esc(m.cat || '—')}</td>
              <td>${esc(m.unit)}</td>
              <td class="r">${num(m.min)}</td>
              <td>${esc(m.supplier || '—')}</td>
              <td class="act">
                <button class="e" onclick="editMat('${m.id}')">Editar</button>
                <button class="x" onclick="delMat('${m.id}')">Excluir</button>
              </td>
            </tr>
          `).join('') || '<tr><td colspan="6" class="empty">Nenhum material cadastrado.</td></tr>'}
        </tbody>
      </table>
    </div>
    <div class="card fc${editingProd ? ' editing' : ''}">
      <h2>${editingProd ? 'Editar produto' : 'Cadastrar produto'}</h2>
      <div class="grid">
        <div><label>Nome do produto</label><input id="prn" value="${editingProd ? esc(editingProd.name) : ''}" placeholder="Ex: Sacola 40 × 50 cm (Mesclado)"></div>
        <div><label>Unidade</label><input id="pru" value="${editingProd ? esc(editingProd.unit || 'pct') : 'pct'}" placeholder="pct, fardo, un, kg"></div>
        <div><label>Meta padrão (opcional)</label><input id="prg" type="number" min="0" step="any" value="${editingProd && Number(editingProd.goal) > 0 ? editingProd.goal : ''}"></div>
      </div>
      <div class="form-actions">
        <button class="p" onclick="addProduct()">${editingProd ? 'Salvar alterações' : 'Salvar produto'}</button>
        ${editingProd ? `<button class="s" onclick="cancelEdit('produtos')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg-prod"></div>
    </div>
    <div class="card tw" tabindex="0" role="region" aria-label="Produtos cadastrados">
      <table>
        <thead>
          <tr>
            ${sortTh('produtos', 'name', 'Produto')}
            ${sortTh('produtos', 'unit', 'Unid.')}
            ${sortTh('produtos', 'goal', 'Meta padrão', 'r')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${sortedProd.map(p => `
            <tr>
              <td>${esc(p.name)}</td>
              <td>${esc(p.unit || 'un')}</td>
              <td class="r">${Number(p.goal) > 0 ? num(p.goal) : '—'}</td>
              <td class="act">
                <button class="e" onclick="editProduct('${p.id}')">Editar</button>
                <button class="x" onclick="delProduct('${p.id}')">Excluir</button>
              </td>
            </tr>
          `).join('') || '<tr><td colspan="4" class="empty">Nenhum produto cadastrado. O cadastro é opcional: preenche unidade e meta ao registrar produção.</td></tr>'}
        </tbody>
      </table>
    </div>
    <div class="card">
      <h2>Exportar planilha (CSV) e backup</h2>
      <div class="backup-grid">
        <div class="backup-col">
          <h3>Exportar dados</h3>
          <div class="bar">
            <button class="p" onclick="exportCsv()">${icon('csv')} Exportar planilha (CSV / Excel)</button>
            <button class="s" onclick="exportJson()">Exportar backup (JSON)</button>
          </div>
        </div>
        <div class="backup-col">
          <h3>Importar backup</h3>
          <label for="imp-json">Selecionar arquivo JSON</label>
          <input id="imp-json" type="file" accept=".json" onchange="importJson(this)">
        </div>
      </div>
    </div>
  `;
}
