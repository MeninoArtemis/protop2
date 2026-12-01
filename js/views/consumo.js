/* CONSUMO NA FÁBRICA */
function prevConsumption() {
  const el = $('#pc');
  if (!el) return;
  const mid = val('cm');
  const qty = nval('cq');
  const m = mat(mid);
  if (!m) { el.innerHTML = ''; return; }
  const editing = EDIT.consumo ? S.consumptions.find(c => c.id === EDIT.consumo) : null;
  const st = matStats(mid);
  const stock = st.stock + (editing && editing.mid === mid ? Number(editing.qty) || 0 : 0);
  const est = qty * st.avgCost;
  const rem = stock - qty;
  el.innerHTML = `Custo médio: <span>${brl(st.avgCost)}/${esc(m.unit)}</span> · Custo estimado: <b>${brl(est)}</b> · Saldo restante: <strong class="${rem < 0 ? 'neg' : 'pos'}">${num(rem)} ${esc(m.unit)}</strong>`;
}

function editConsumption(id) {
  EDIT.consumo = id;
  render();
  scrollTo(0, 0);
}

function addConsumption() {
  const mid = val('cm'), qty = nval('cq');
  if (!mid || qty <= 0) return msg('Selecione um material e informe quantidade maior que zero.');
  const editing = EDIT.consumo ? S.consumptions.find(c => c.id === EDIT.consumo) : null;
  const st = matStats(mid);
  const available = st.stock + (editing && editing.mid === mid ? Number(editing.qty) || 0 : 0);
  if (qty > available) return msg(`Saldo insuficiente no estoque (disponível: ${num(available)}).`);
  const payload = { date: val('cd') || today(), mid, qty, area: val('ca').trim() || 'Produção' };
  const cost = +(qty * st.avgCost).toFixed(2);

  if (EDIT.consumo) {
    const idx = S.consumptions.findIndex(c => c.id === EDIT.consumo);
    if (idx !== -1) {
      const prev = S.consumptions[idx];
      const same = prev.mid === mid && Number(prev.qty) === qty;
      S.consumptions[idx] = { ...prev, ...payload, cost: same ? prev.cost : cost };
    }
    EDIT.consumo = null;
    save('Alterações salvas');
    return render();
  }

  S.consumptions.unshift({ id: uid(), ...payload, cost });
  save();
  render();
}

function delConsumption(id) {
  if (!confirm('Excluir este registro de consumo?')) return;
  S.consumptions = S.consumptions.filter(c => c.id !== id);
  if (EDIT.consumo === id) EDIT.consumo = null;
  save();
  render();
}

function consumo() {
  if (!S.materials.length) return '<div class="card empty">Cadastre um material primeiro na aba <strong>Estoque materiais</strong>.<div class="bar" style="justify-content:center;margin-top:12px"><button class="p" onclick="go(\'estoque\')">Ir para Estoque materiais</button></div></div>';

  const editing = EDIT.consumo ? S.consumptions.find(c => c.id === EDIT.consumo) : null;

  const list = fc()
    .map(c => ({
      c,
      matName: mname(c.mid),
      search: [dt(c.date), mname(c.mid), c.area, num(c.qty), brl(c.cost)]
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'consumo', {
    date: x => x.c.date,
    mat: x => x.matName,
    area: x => x.c.area || '',
    qty: x => Number(x.c.qty) || 0,
    cost: x => Number(x.c.cost) || 0
  });

  const totalQty = sum(sorted, x => x.c.qty);
  const totalCost = sum(sorted, x => x.c.cost);

  const rows = sorted.map(({ c, matName }) => `
    <tr>
      <td data-label="Data">${dt(c.date)}</td>
      <td data-label="Material" class="card-title">${esc(matName)}</td>
      <td data-label="Setor / Linha">${esc(c.area)}</td>
      <td data-label="Qtd" class="r">${num(c.qty)}</td>
      <td data-label="Custo" class="r">${brl(c.cost)}</td>
      <td class="act">
        <button class="e" onclick="editConsumption('${c.id}')">Editar</button>
        <button class="x" onclick="delConsumption('${c.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar consumo de material' : 'Consumo de material (saída para produção)'}</h2>
      <div class="grid">
        <div><label>Data</label><input id="cd" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div class="span2"><label>Material</label><select id="cm" onchange="prevConsumption()">${matOptions(editing ? editing.mid : '')}</select></div>
        <div><label>Quantidade consumida</label><input id="cq" type="number" min="0" step="any" value="${editing ? editing.qty : ''}" oninput="prevConsumption()"></div>
        <div><label>Setor / Linha</label><input id="ca" list="dl-areas" value="${editing ? esc(editing.area) : ''}" placeholder="Ex: Extrusão 01, Corte e Solda"></div>
      </div>
      ${areaDatalist()}
      <div class="prev" id="pc"></div>
      <div class="form-actions">
        <button class="p" onclick="addConsumption()">${editing ? 'Salvar alterações' : 'Registrar consumo'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('consumo')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar()}
    ${mobileSort('consumo', [
      ['', 'Padrão (mais recentes)'],
      ['date:-1', 'Data (mais recente)'],
      ['date:1', 'Data (mais antiga)'],
      ['mat:1', 'Material (A–Z)'],
      ['area:1', 'Setor / Linha (A–Z)'],
      ['qty:-1', 'Qtd (maior)'],
      ['cost:-1', 'Custo (maior)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Consumo de materiais">
      <table>
        <thead>
          <tr>
            ${sortTh('consumo', 'date', 'Data')}
            ${sortTh('consumo', 'mat', 'Material')}
            ${sortTh('consumo', 'area', 'Setor / Linha')}
            ${sortTh('consumo', 'qty', 'Qtd', 'r')}
            ${sortTh('consumo', 'cost', 'Custo', 'r')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(6, 'Nenhum consumo no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'registro' : 'registros'})</td>
              <td data-label="Qtd total" class="r">${num(totalQty)}</td>
              <td data-label="Custo total" class="r">${brl(totalCost)}</td>
              <td class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
