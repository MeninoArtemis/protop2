/* PRODUÇÃO */
const PROD_LINES = ['Linha 1', 'Linha 2'];
const goalPct = p => (Number(p.goal) > 0 ? Math.round((Number(p.qty) || 0) / Number(p.goal) * 100) : null);

const goalBadge = pct => pct === null
  ? '—'
  : `<span class="badge ${pct >= 100 ? 'pos' : pct >= 80 ? 'warn' : 'neg'}">${num(pct)}%</span>`;

// Unidades diferentes não se somam: o total sai separado por unidade ("635 un · 120 kg")
function unitTotals(list, fn) {
  const m = {};
  list.forEach(p => { m[punit(p)] = (m[punit(p)] || 0) + (Number(fn(p)) || 0); });
  return Object.entries(m).map(([u, v]) => `${num(v)} ${esc(u)}`).join(' · ') || '0';
}

// Meta e produzido dos registros que têm meta, por unidade
function unitGoals(list) {
  const m = {};
  list.filter(p => Number(p.goal) > 0).forEach(p => {
    const u = punit(p);
    m[u] = m[u] || { goal: 0, qty: 0 };
    m[u].goal += Number(p.goal);
    m[u].qty += Number(p.qty) || 0;
  });
  return m;
}

const goalsText = m => Object.entries(m).map(([u, g]) => `${num(g.goal)} ${esc(u)}`).join(' · ') || '—';

function attainText(m) {
  const e = Object.entries(m).map(([u, g]) => [u, Math.round(g.qty / g.goal * 100)]);
  if (!e.length) return '—';
  return e.length === 1 ? `${num(e[0][1])}%` : e.map(([u, p]) => `${num(p)}% ${esc(u)}`).join(' · ');
}

const productByName = name => {
  const n = String(name || '').trim().toLowerCase();
  return n ? S.products.find(p => p.name.toLowerCase() === n) : null;
};

// Ao escolher um produto cadastrado: preenche a unidade e a meta padrão
function onProductChange() {
  const p = productByName(val('pp'));
  if (p) {
    $('#pu').value = p.unit || 'un';
    const g = $('#pg');
    if (g && (!g.value || g.dataset.auto)) {
      g.value = Number(p.goal) > 0 ? p.goal : '';
      if (g.value) g.dataset.auto = '1'; else delete g.dataset.auto;
    }
  }
  prevProduction();
}

function onGoalInput() {
  const g = $('#pg');
  if (g) delete g.dataset.auto;
  prevProduction();
}

function prevProduction() {
  const el = $('#pv');
  if (!el) return;
  const qty = nval('pq'), goal = nval('pg');
  const unit = esc(val('pu').trim() || 'un');
  if (goal <= 0) { el.innerHTML = 'Informe uma meta (opcional) para acompanhar o atingimento.'; return; }
  const diff = qty - goal;
  el.innerHTML = `Atingimento da meta: <b>${num(Math.round(qty / goal * 100))}%</b> · Diferença: <strong class="${diff < 0 ? 'neg' : 'pos'}">${diff > 0 ? '+' : ''}${num(diff)} ${unit}</strong>`;
}

function editProduction(id) {
  EDIT.producao = id;
  render();
  scrollTo(0, 0);
}

function addProduction() {
  const product = val('pp').trim(), qty = nval('pq');
  if (!product || qty <= 0) return msg('Informe o produto e uma quantidade produzida maior que zero.');
  const payload = {
    date: val('pd') || today(),
    line: val('pl') || 'Linha 1',
    product,
    unit: val('pu').trim() || 'un',
    area: val('pa').trim() || 'Produção',
    qty,
    goal: nval('pg'),
    note: val('po').trim()
  };

  if (EDIT.producao) {
    const idx = S.productions.findIndex(p => p.id === EDIT.producao);
    if (idx !== -1) S.productions[idx] = { ...S.productions[idx], ...payload };
    EDIT.producao = null;
    save('Alterações salvas');
    return render();
  }

  S.productions.unshift({ id: uid(), ...payload });
  save();
  render();
}

function delProduction(id) {
  if (!confirm('Excluir este registro de produção?')) return;
  S.productions = S.productions.filter(p => p.id !== id);
  if (EDIT.producao === id) EDIT.producao = null;
  save();
  render();
}

/* PRODUTOS (unidade e meta padrão) */
function editProduct(id) {
  EDIT.produtos = id;
  render();
  const el = $('#prn');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

function producao() {
  const editing = EDIT.producao ? S.productions.find(p => p.id === EDIT.producao) : null;
  const editingLine = editing ? prodLine(editing) : 'Linha 1';
  const lines = editing && !PROD_LINES.includes(editingLine) ? [editingLine, ...PROD_LINES] : PROD_LINES;

  const editingProd = EDIT.produtos ? S.products.find(p => p.id === EDIT.produtos) : null;
  const sortedProd = sortRows(S.products, 'produtos', {
    name: p => p.name,
    unit: p => p.unit || '',
    goal: p => Number(p.goal) || 0
  });

  const period = fp();
  const l1 = period.filter(p => prodLine(p) === 'Linha 1');
  const l2 = period.filter(p => prodLine(p) === 'Linha 2');
  const goals = unitGoals(period);
  const withGoal = period.filter(p => Number(p.goal) > 0).length;

  // Custo de material por unidade produzida: consumo × produção do mesmo setor / linha
  const areaKey = a => String(a || '').trim().toLowerCase();
  const cons = fc();
  const areas = new Map();
  period.forEach(p => { if (!areas.has(areaKey(p.area))) areas.set(areaKey(p.area), p.area); });
  const costRows = [...areas]
    .map(([k, label]) => {
      const recs = period.filter(p => areaKey(p.area) === k);
      const units = new Set(recs.map(punit));
      return {
        label,
        recs,
        qty: sum(recs, p => p.qty),
        cost: sum(cons.filter(c => areaKey(c.area) === k), c => c.cost),
        unit: units.size === 1 ? [...units][0] : null
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

  const allUnits = new Set(period.map(punit));
  const costTotal = sum(costRows, r => r.cost);
  const costPerUnit = allUnits.size === 1 && costTotal > 0 ? costTotal / sum(period, p => p.qty) : null;
  const costSub = costPerUnit !== null ? 'Consumo de material ÷ produzido'
    : !period.length ? 'Sem produção no período'
    : allUnits.size > 1 ? 'Unidades diferentes: veja por setor'
    : 'Sem consumo nos setores produzidos';

  const list = period
    .filter(p => PROD_LINE_FILTER === 'all' || prodLine(p) === PROD_LINE_FILTER)
    .map(p => ({
      p,
      line: prodLine(p),
      pct: goalPct(p),
      search: [dt(p.date), prodLine(p), p.product, p.area, num(p.qty), punit(p), num(p.goal), p.note || '']
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'producao', {
    date: x => x.p.date,
    line: x => x.line,
    product: x => x.p.product || '',
    area: x => x.p.area || '',
    qty: x => Number(x.p.qty) || 0,
    goal: x => Number(x.p.goal) || 0,
    pct: x => (x.pct === null ? -1 : x.pct)
  });

  const footGoals = unitGoals(sorted.map(x => x.p));
  const footKeys = Object.keys(footGoals);
  const footPct = footKeys.length === 1 ? Math.round(footGoals[footKeys[0]].qty / footGoals[footKeys[0]].goal * 100) : null;

  const rows = sorted.map(({ p, line, pct }) => `
    <tr>
      <td data-label="Data">${dt(p.date)}</td>
      <td data-label="Linha"><span class="badge ${line === 'Linha 1' ? 'pos' : line === 'Linha 2' ? 'warn' : ''}">${esc(line)}</span></td>
      <td data-label="Produto" class="card-title">${esc(p.product)}</td>
      <td data-label="Setor / Máquina">${esc(p.area)}</td>
      <td data-label="Produzido" class="r"><b>${num(p.qty)}</b> ${esc(punit(p))}</td>
      <td data-label="Meta" class="r">${Number(p.goal) > 0 ? num(p.goal) : '—'}</td>
      <td data-label="% da meta" class="r">${goalBadge(pct)}</td>
      <td data-label="Observação" class="cut" title="${esc(p.note || '')}">${esc(p.note || '—')}</td>
      <td class="act">
        <button class="e" onclick="editProduction('${p.id}')">Editar</button>
        <button class="x" onclick="delProduction('${p.id}')">Excluir</button>
      </td>
    </tr>
  `);

  const lineFilterBar = `
    <div class="bar">
      <span>Linha:</span>
      <button class="${PROD_LINE_FILTER === 'all' ? 'p' : 's'}" onclick="PROD_LINE_FILTER='all';render()">Todas (${period.length})</button>
      <button class="${PROD_LINE_FILTER === 'Linha 1' ? 'p' : 's'}" onclick="PROD_LINE_FILTER='Linha 1';render()">Linha 1 (${l1.length})</button>
      <button class="${PROD_LINE_FILTER === 'Linha 2' ? 'p' : 's'}" onclick="PROD_LINE_FILTER='Linha 2';render()">Linha 2 (${l2.length})</button>
    </div>
  `;

  const costHtml = costRows.map(r => `
    <tr>
      <td data-label="Setor / Linha" class="card-title">${esc(r.label)}</td>
      <td data-label="Produzido" class="r">${unitTotals(r.recs, p => p.qty)}</td>
      <td data-label="Consumo de material" class="r">${r.cost > 0 ? brl(r.cost) : '—'}</td>
      <td data-label="Custo por unidade" class="r">${r.unit && r.cost > 0 ? `<b>${brl(r.cost / r.qty)}</b>/${esc(r.unit)}` : '—'}</td>
    </tr>
  `).join('') || '<tr><td colspan="4" class="empty">Sem produção no período.</td></tr>';

  return `
    ${periodBar()}
    <div class="kpi-grid">
      <div class="kpi"><small>Total produzido</small><b>${unitTotals(period, p => p.qty)}</b><span class="sub">${period.length} ${period.length === 1 ? 'registro' : 'registros'} no período</span></div>
      <div class="kpi"><small>Produção Linha 1</small><b class="pos">${unitTotals(l1, p => p.qty)}</b><span class="sub">${l1.length} ${l1.length === 1 ? 'registro' : 'registros'} · Meta: ${attainText(unitGoals(l1))}</span></div>
      <div class="kpi"><small>Produção Linha 2</small><b class="warn">${unitTotals(l2, p => p.qty)}</b><span class="sub">${l2.length} ${l2.length === 1 ? 'registro' : 'registros'} · Meta: ${attainText(unitGoals(l2))}</span></div>
      <div class="kpi"><small>Custo de material / unidade</small><b>${costPerUnit === null ? '—' : `${brl(costPerUnit)}/${esc([...allUnits][0])}`}</b><span class="sub">${costSub}</span></div>
      <div class="kpi"><small>Meta do período</small><b>${goalsText(goals)}</b><span class="sub">${withGoal} ${withGoal === 1 ? 'registro' : 'registros'} com meta</span></div>
      <div class="kpi"><small>Atingimento da meta</small><b>${attainText(goals)}</b></div>
    </div>
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar registro de produção' : 'Registrar produção'}</h2>
      <div class="grid">
        <div><label>Data</label><input id="pd" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div><label>Linha</label><select id="pl">${lines.map(l => `<option value="${esc(l)}"${editingLine === l ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>
        <div><label>Produto</label><input id="pp" list="dl-products" value="${editing ? esc(editing.product) : ''}" placeholder="Ex: Sacola 40 × 50 cm (Mesclado)" oninput="onProductChange()"></div>
        <div><label>Setor / Máquina</label><input id="pa" list="dl-areas" value="${editing ? esc(editing.area) : ''}" placeholder="Ex: Extrusão 01 - Sacolas"></div>
        <div><label>Quantidade produzida</label><input id="pq" type="number" min="0" step="any" value="${editing ? editing.qty : ''}" oninput="prevProduction()"></div>
        <div><label>Unidade</label><input id="pu" value="${editing ? esc(punit(editing)) : 'pct'}" placeholder="pct, fardo, un, kg" oninput="prevProduction()"></div>
        <div><label>Meta (opcional)</label><input id="pg" type="number" min="0" step="any" value="${editing && Number(editing.goal) > 0 ? editing.goal : ''}" oninput="onGoalInput()"></div>
        <div class="span2"><label>Observação</label><input id="po" value="${editing ? esc(editing.note || '') : ''}" placeholder="Ex: Lote PEBD reciclado, ajuste de faca, troca de tela"></div>
      </div>
      ${datalist('dl-products', uniq([...S.products.map(p => p.name), ...S.productions.map(p => p.product)]))}
      ${areaDatalist()}
      <div class="prev" id="pv"></div>
      <div class="form-actions">
        <button class="p" onclick="addProduction()">${editing ? 'Salvar alterações' : 'Registrar produção'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('producao')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${lineFilterBar}
    ${searchBar('Buscar linha, produto, setor ou observação...')}
    ${mobileSort('producao', [
      ['', 'Padrão (mais recentes)'],
      ['date:-1', 'Data (mais recente)'],
      ['date:1', 'Data (mais antiga)'],
      ['line:1', 'Linha (1 → 2)'],
      ['product:1', 'Produto (A–Z)'],
      ['qty:-1', 'Produzido (maior)'],
      ['pct:-1', '% da meta (maior)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Registros de produção">
      <table>
        <thead>
          <tr>
            ${sortTh('producao', 'date', 'Data')}
            ${sortTh('producao', 'line', 'Linha')}
            ${sortTh('producao', 'product', 'Produto')}
            ${sortTh('producao', 'area', 'Setor / Máquina')}
            ${sortTh('producao', 'qty', 'Produzido', 'r')}
            ${sortTh('producao', 'goal', 'Meta', 'r')}
            ${sortTh('producao', 'pct', '% da meta', 'r')}
            <th scope="col">Observação</th>
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(9, 'Nenhuma produção registrada no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="4" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'registro' : 'registros'})</td>
              <td data-label="Produzido total" class="r">${unitTotals(sorted.map(x => x.p), p => p.qty)}</td>
              <td data-label="Meta total" class="r">${goalsText(footGoals)}</td>
              <td data-label="Atingimento" class="r">${goalBadge(footPct)}</td>
              <td colspan="2" class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
    <h2 class="sec">Saldo de produto acabado (Produzido × Vendido)</h2>
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Saldo de produto acabado">
      <table>
        <thead>
          <tr>
            <th scope="col">Produto</th>
            <th scope="col" class="r">Produzido</th>
            <th scope="col" class="r">Vendido</th>
            <th scope="col" class="r">Saldo em estoque</th>
            <th scope="col">Situação</th>
          </tr>
        </thead>
        <tbody>
          ${finishedStockStats().map(r => {
            const stCls = r.stock > 0 ? 'pos' : r.stock === 0 ? 'warn' : 'neg';
            const stLbl = r.stock > 0 ? 'Disponível' : r.stock === 0 ? 'Zerado' : 'Acima do produzido';
            return `
              <tr>
                <td data-label="Produto" class="card-title">${esc(r.name)}</td>
                <td data-label="Produzido" class="r">${num(r.produced)} ${esc(r.unit)}</td>
                <td data-label="Vendido" class="r">${num(r.sold)} ${esc(r.unit)}</td>
                <td data-label="Saldo em estoque" class="r"><b class="${stCls}">${num(r.stock)}</b> ${esc(r.unit)}</td>
                <td data-label="Situação"><span class="badge ${stCls}">${stLbl}</span></td>
              </tr>
            `;
          }).join('') || '<tr><td colspan="5" class="empty">Nenhum produto produzido ou vendido ainda.</td></tr>'}
        </tbody>
      </table>
    </div>
    <h2 class="sec">Custo de material por unidade produzida</h2>
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Custo de material por unidade produzida">
      <table>
        <thead>
          <tr>
            <th scope="col">Setor / Linha</th>
            <th scope="col" class="r">Produzido</th>
            <th scope="col" class="r">Consumo de material</th>
            <th scope="col" class="r">Custo por unidade</th>
          </tr>
        </thead>
        <tbody>${costHtml}</tbody>
      </table>
    </div>
    <p class="hint">Cruza o consumo de material com a produção do mesmo setor / linha no período. Use o mesmo nome de setor nos dois registros; setores com mais de uma unidade não têm custo por unidade.</p>
    <h2 class="sec">Cadastro de produtos (unidade e meta padrão)</h2>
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
    ${mobileSort('produtos', [
      ['', 'Padrão'],
      ['name:1', 'Produto (A–Z)'],
      ['name:-1', 'Produto (Z–A)'],
      ['goal:-1', 'Meta padrão (maior)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Produtos cadastrados">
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
              <td data-label="Produto" class="card-title">${esc(p.name)}</td>
              <td data-label="Unid.">${esc(p.unit || 'un')}</td>
              <td data-label="Meta padrão" class="r">${Number(p.goal) > 0 ? num(p.goal) : '—'}</td>
              <td class="act">
                <button class="e" onclick="editProduct('${p.id}')">Editar</button>
                <button class="x" onclick="delProduct('${p.id}')">Excluir</button>
              </td>
            </tr>
          `).join('') || '<tr><td colspan="4" class="empty">Nenhum produto cadastrado. O cadastro é opcional: preenche unidade e meta ao registrar produção.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}
