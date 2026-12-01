/* CRÉDITO DE SÓCIO */
function editCredit(id) {
  EDIT.creditos = id;
  render();
  scrollTo(0, 0);
}

function addCredit() {
  const desc = val('crd').trim();
  const v = nval('crv');
  if (!desc || v <= 0) return msg('Informe a descrição e um valor maior que zero.');

  const payload = {
    date: val('crt') || today(),
    partner: val('crp').trim() || 'Sócio',
    desc,
    val: v
  };

  if (!Array.isArray(S.partnerCredits)) S.partnerCredits = [];

  if (EDIT.creditos) {
    const idx = S.partnerCredits.findIndex(c => c.id === EDIT.creditos);
    if (idx !== -1) S.partnerCredits[idx] = { ...S.partnerCredits[idx], ...payload };
    EDIT.creditos = null;
    save('Alterações salvas');
    return render();
  }

  S.partnerCredits.unshift({ id: uid(), ...payload });
  save();
  render();
}

function delCredit(id) {
  if (!confirm('Excluir este crédito de sócio?')) return;
  S.partnerCredits = (S.partnerCredits || []).filter(c => c.id !== id);
  if (EDIT.creditos === id) EDIT.creditos = null;
  save();
  render();
}

function creditos() {
  const all = S.partnerCredits || [];
  const editing = EDIT.creditos ? all.find(c => c.id === EDIT.creditos) : null;
  const period = fcr();
  const totalPeriod = sum(period, c => c.val);
  const totalAll = sum(all, c => c.val);

  const list = period
    .map(c => ({
      c,
      search: [dt(c.date), c.partner || '', c.desc || '', brl(c.val)]
    }))
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'creditos', {
    date: a => a.c.date,
    partner: a => a.c.partner || '',
    desc: a => a.c.desc || '',
    val: a => Number(a.c.val) || 0
  });

  const totalShown = sum(sorted, a => a.c.val);

  const rows = sorted.map(({ c }) => `
    <tr>
      <td data-label="Data">${dt(c.date)}</td>
      <td data-label="Sócio">${esc(c.partner || 'Sócio')}</td>
      <td data-label="Descrição" class="card-title">${esc(c.desc)}</td>
      <td data-label="Valor" class="r"><b class="pos">${brl(c.val)}</b></td>
      <td class="act">
        <button class="e" onclick="editCredit('${c.id}')">Editar</button>
        <button class="x" onclick="delCredit('${c.id}')">Excluir</button>
      </td>
    </tr>
  `);

  return `
    ${periodBar()}
    <div class="kpi-grid">
      <div class="kpi"><small>Crédito de sócio (período)</small><b class="pos">${brl(totalPeriod)}</b><span class="sub">${period.length} ${period.length === 1 ? 'aporte' : 'aportes'}</span></div>
      <div class="kpi"><small>Total acumulado (todos os períodos)</small><b>${brl(totalAll)}</b><span class="sub">${all.length} ${all.length === 1 ? 'registro' : 'registros'}</span></div>
    </div>
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar crédito de sócio' : 'Novo crédito de sócio'}</h2>
      <div class="grid">
        <div><label>Sócio</label><input id="crp" list="dl-partners" value="${editing ? esc(editing.partner || '') : ''}" placeholder="Ex: Sócio 1, João"></div>
        <div><label>Descrição</label><input id="crd" value="${editing ? esc(editing.desc) : ''}" placeholder="Ex: Aporte para capital de giro ou máquina"></div>
        <div><label>Valor (R$)</label><input id="crv" type="number" min="0" step="0.01" value="${editing ? editing.val : ''}"></div>
        <div><label>Data</label><input id="crt" type="date" value="${editing ? esc(editing.date) : today()}"></div>
      </div>
      ${datalist('dl-partners', uniq(all.map(c => c.partner)))}
      <div class="form-actions">
        <button class="p" onclick="addCredit()">${editing ? 'Salvar alterações' : 'Registrar crédito'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('creditos')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar('Buscar sócio ou descrição...')}
    ${mobileSort('creditos', [
      ['', 'Padrão (mais recentes)'],
      ['date:-1', 'Data (mais recente)'],
      ['date:1', 'Data (mais antiga)'],
      ['partner:1', 'Sócio (A–Z)'],
      ['val:-1', 'Valor (maior)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Créditos de sócio">
      <table>
        <thead>
          <tr>
            ${sortTh('creditos', 'date', 'Data')}
            ${sortTh('creditos', 'partner', 'Sócio')}
            ${sortTh('creditos', 'desc', 'Descrição')}
            ${sortTh('creditos', 'val', 'Valor', 'r')}
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(5, 'Nenhum crédito de sócio no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'crédito' : 'créditos'})</td>
              <td data-label="Valor total" class="r">${brl(totalShown)}</td>
              <td class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
