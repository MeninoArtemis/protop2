/* PERDA DE MATERIAL DA FÁBRICA */
function prevLoss() {
  const el = $('#pl');
  if (!el) return;
  const mid = val('lm');
  const qty = nval('lq');
  const m = mat(mid);
  if (!m) return;
  const st = matStats(mid);
  const est = qty * st.avgCost;
  el.innerHTML = `Custo médio do material: <span>${brl(st.avgCost)}/${esc(m.unit)}</span> · Prejuízo estimado: <b class="neg">${brl(est)}</b>`;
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
  if (!S.materials.length) return '<div class="card empty">Cadastre um material primeiro na aba Cadastros e planilha.</div>';

  const editing = EDIT.perdas ? S.losses.find(l => l.id === EDIT.perdas) : null;

  const list = fl()
    .map(l => ({
      l,
      matName: mname(l.mid),
      search: [dt(l.date), mname(l.mid), l.area, num(l.qty), brl(l.cost), l.reason]
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'perdas', {
    date: x => x.l.date,
    mat: x => x.matName,
    area: x => x.l.area || '',
    qty: x => Number(x.l.qty) || 0,
    cost: x => Number(x.l.cost) || 0,
    reason: x => x.l.reason || ''
  });

  const totalQty = sum(sorted, x => x.l.qty);
  const totalCost = sum(sorted, x => x.l.cost);

  const rows = sorted.map(({ l, matName }) => `
    <tr>
      <td>${dt(l.date)}</td>
      <td>${esc(matName)}</td>
      <td>${esc(l.area)}</td>
      <td class="r">${num(l.qty)}</td>
      <td class="r"><span class="neg">${brl(l.cost)}</span></td>
      <td>${esc(l.reason)}</td>
      <td class="act">
        <button class="e" onclick="editLoss('${l.id}')">Editar</button>
        <button class="x" onclick="delLoss('${l.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar aparas / perda de material' : 'Registrar aparas e perdas de material'}</h2>
      <div class="grid">
        <div><label>Data</label><input id="ld" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div class="span2"><label>Material</label><select id="lm" onchange="prevLoss()">${matOptions(editing ? editing.mid : '')}</select></div>
        <div><label>Quantidade perdida</label><input id="lq" type="number" min="0" step="any" value="${editing ? editing.qty : ''}" oninput="prevLoss()"></div>
        <div><label>Setor / Linha</label><input id="la" list="dl-areas" value="${editing ? esc(editing.area) : ''}" placeholder="Ex: Extrusão 01, Corte e Solda"></div>
        <div class="wide"><label>Motivo da perda</label><input id="lr" value="${editing ? esc(editing.reason || '') : ''}" placeholder="Ex: Aparas para reprocessamento, refugo, queima"></div>
      </div>
      ${areaDatalist()}
      <div class="prev" id="pl"></div>
      <div class="form-actions">
        <button class="p" onclick="addLoss()">${editing ? 'Salvar alterações' : 'Registrar perda'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('perdas')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar()}
    <div class="card tw" tabindex="0" role="region" aria-label="Perdas de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('perdas', 'date', 'Data')}
            ${sortTh('perdas', 'mat', 'Material')}
            ${sortTh('perdas', 'area', 'Setor')}
            ${sortTh('perdas', 'qty', 'Qtd', 'r')}
            ${sortTh('perdas', 'cost', 'Gasto / Perda (R$)', 'r')}
            ${sortTh('perdas', 'reason', 'Motivo')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(7, 'Nenhuma perda de material no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3">Total (${sorted.length} ${sorted.length === 1 ? 'perda' : 'perdas'})</td>
              <td class="r">${num(totalQty)}</td>
              <td class="r"><span class="neg">${brl(totalCost)}</span></td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
