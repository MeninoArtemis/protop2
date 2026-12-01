/* APARAS E PERDAS DE MATERIAL DA FÁBRICA */
const lossKind = l => (l.kind === 'reaproveitavel' ? 'reaproveitavel' : 'definitiva');
const lossKindBadge = l => (lossKind(l) === 'reaproveitavel'
  ? '<span class="badge warn">Reaproveitável</span>'
  : '<span class="badge neg">Perda definitiva</span>');

function prevLoss() {
  const el = $('#pl');
  if (!el) return;
  const mid = val('lm');
  const qty = nval('lq');
  const m = mat(mid);
  if (!m) return;
  const st = matStats(mid);
  const est = qty * st.avgCost;
  const isReap = val('lk') === 'reaproveitavel';
  const lbl = isReap ? 'Valor em apara reaproveitável' : 'Prejuízo estimado (perda definitiva)';
  el.innerHTML = `Custo médio do material: <span>${brl(st.avgCost)}/${esc(m.unit)}</span> · ${lbl}: <b class="${isReap ? 'warn' : 'neg'}">${brl(est)}</b>`;
}

function editLoss(id) {
  EDIT.perdas = id;
  render();
  scrollTo(0, 0);
}

function addLoss() {
  const mid = val('lm'), qty = nval('lq');
  if (!mid || qty <= 0) return msg('Selecione um material e informe quantidade maior que zero.');
  const editing = EDIT.perdas ? S.losses.find(l => l.id === EDIT.perdas) : null;
  const st = matStats(mid);
  const available = st.stock + (editing && editing.mid === mid ? Number(editing.qty) || 0 : 0);
  if (qty > available) return msg(`Saldo insuficiente no estoque (disponível: ${num(available)}).`);
  const payload = {
    date: val('ld') || today(),
    mid,
    qty,
    area: val('la').trim() || 'Produção',
    kind: val('lk') === 'reaproveitavel' ? 'reaproveitavel' : 'definitiva',
    reason: val('lr').trim() || 'Refugo / Quebra / Avaria'
  };
  const cost = +(qty * st.avgCost).toFixed(2);

  if (EDIT.perdas) {
    const idx = S.losses.findIndex(l => l.id === EDIT.perdas);
    if (idx !== -1) {
      const prev = S.losses[idx];
      const same = prev.mid === mid && Number(prev.qty) === qty;
      S.losses[idx] = { ...prev, ...payload, cost: same ? prev.cost : cost };
    }
    EDIT.perdas = null;
    save('Alterações salvas');
    return render();
  }

  S.losses.unshift({ id: uid(), ...payload, cost });
  save();
  render();
}

function delLoss(id) {
  if (!confirm('Excluir este registro de perda?')) return;
  S.losses = S.losses.filter(l => l.id !== id);
  if (EDIT.perdas === id) EDIT.perdas = null;
  save();
  render();
}

function perdas() {
  if (!S.materials.length) return '<div class="card empty">Cadastre um material primeiro na aba <strong>Estoque materiais</strong>.<div class="bar" style="justify-content:center;margin-top:12px"><button class="p" onclick="go(\'estoque\')">Ir para Estoque materiais</button></div></div>';

  const editing = EDIT.perdas ? S.losses.find(l => l.id === EDIT.perdas) : null;

  const period = fl();
  const reapList = period.filter(l => lossKind(l) === 'reaproveitavel');
  const defList = period.filter(l => lossKind(l) === 'definitiva');
  const reapCost = sum(reapList, l => l.cost);
  const defCost = sum(defList, l => l.cost);

  const list = period
    .map(l => ({
      l,
      matName: mname(l.mid),
      kindLabel: lossKind(l) === 'reaproveitavel' ? 'Reaproveitável' : 'Perda definitiva',
      search: [dt(l.date), mname(l.mid), l.area, lossKind(l) === 'reaproveitavel' ? 'Reaproveitável' : 'Perda definitiva', num(l.qty), brl(l.cost), l.reason]
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'perdas', {
    date: x => x.l.date,
    mat: x => x.matName,
    area: x => x.l.area || '',
    kind: x => x.kindLabel,
    qty: x => Number(x.l.qty) || 0,
    cost: x => Number(x.l.cost) || 0,
    reason: x => x.l.reason || ''
  });

  const totalQty = sum(sorted, x => x.l.qty);
  const totalCost = sum(sorted, x => x.l.cost);

  const rows = sorted.map(({ l, matName }) => `
    <tr>
      <td data-label="Data">${dt(l.date)}</td>
      <td data-label="Material" class="card-title">${esc(matName)}</td>
      <td data-label="Setor">${esc(l.area)}</td>
      <td data-label="Tipo">${lossKindBadge(l)}</td>
      <td data-label="Qtd" class="r">${num(l.qty)}</td>
      <td data-label="Valor (R$)" class="r"><span class="${lossKind(l) === 'reaproveitavel' ? 'warn' : 'neg'}">${brl(l.cost)}</span></td>
      <td data-label="Motivo">${esc(l.reason)}</td>
      <td class="act">
        <button class="e" onclick="editLoss('${l.id}')">Editar</button>
        <button class="x" onclick="delLoss('${l.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="kpi-grid">
      <div class="kpi"><small>Total aparas e perdas (período)</small><b class="neg">${brl(reapCost + defCost)}</b><span class="sub">${period.length} ${period.length === 1 ? 'registro' : 'registros'}</span></div>
      <div class="kpi"><small>Aparas reaproveitáveis</small><b class="warn">${brl(reapCost)}</b><span class="sub">${num(sum(reapList, l => l.qty))} kg/un para reprocessamento</span></div>
      <div class="kpi"><small>Perda definitiva</small><b class="neg">${brl(defCost)}</b><span class="sub">${num(sum(defList, l => l.qty))} kg/un não recuperáveis</span></div>
    </div>
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar aparas / perda de material' : 'Registrar aparas e perdas de material'}</h2>
      <div class="grid">
        <div><label>Data</label><input id="ld" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div class="span2"><label>Material</label><select id="lm" onchange="prevLoss()">${matOptions(editing ? editing.mid : '')}</select></div>
        <div><label>Quantidade</label><input id="lq" type="number" min="0" step="any" value="${editing ? editing.qty : ''}" oninput="prevLoss()"></div>
        <div>
          <label>Tipo</label>
          <select id="lk" onchange="prevLoss()">
            <option value="reaproveitavel"${!editing || lossKind(editing) === 'reaproveitavel' ? ' selected' : ''}>Apara reaproveitável (reprocessamento)</option>
            <option value="definitiva"${editing && lossKind(editing) === 'definitiva' ? ' selected' : ''}>Perda definitiva</option>
          </select>
        </div>
        <div><label>Setor / Linha</label><input id="la" list="dl-areas" value="${editing ? esc(editing.area) : ''}" placeholder="Ex: Extrusão 01, Corte e Solda"></div>
        <div class="wide"><label>Motivo</label><input id="lr" value="${editing ? esc(editing.reason || '') : ''}" placeholder="Ex: Aparas para reprocessamento, refugo, queima"></div>
      </div>
      ${areaDatalist()}
      <div class="prev" id="pl"></div>
      <div class="form-actions">
        <button class="p" onclick="addLoss()">${editing ? 'Salvar alterações' : 'Registrar perda'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('perdas')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar('Buscar material, setor, tipo ou motivo...')}
    ${mobileSort('perdas', [
      ['', 'Padrão (mais recentes)'],
      ['date:-1', 'Data (mais recente)'],
      ['date:1', 'Data (mais antiga)'],
      ['mat:1', 'Material (A–Z)'],
      ['kind:1', 'Tipo (A–Z)'],
      ['qty:-1', 'Qtd (maior)'],
      ['cost:-1', 'Valor (maior)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Aparas e perdas de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('perdas', 'date', 'Data')}
            ${sortTh('perdas', 'mat', 'Material')}
            ${sortTh('perdas', 'area', 'Setor')}
            ${sortTh('perdas', 'kind', 'Tipo')}
            ${sortTh('perdas', 'qty', 'Qtd', 'r')}
            ${sortTh('perdas', 'cost', 'Valor (R$)', 'r')}
            ${sortTh('perdas', 'reason', 'Motivo')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(8, 'Nenhuma apara ou perda registrada no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="4" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'registro' : 'registros'})</td>
              <td data-label="Qtd total" class="r">${num(totalQty)}</td>
              <td data-label="Valor total" class="r"><span class="neg">${brl(totalCost)}</span></td>
              <td colspan="2" class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
