/* VENDAS */
function onSaleProductChange() {
  const p = typeof productByName === 'function' ? productByName(val('vp')) : null;
  if (p && $('#vu')) $('#vu').value = p.unit || 'un';
  prevSale();
}

function prevSale() {
  const el = $('#pvs');
  if (!el) return;
  const qty = nval('vq');
  const unitPrice = nval('vpv');
  const discount = nval('vdsc');
  const unit = esc(val('vu').trim() || 'un');
  const gross = qty * unitPrice;
  const total = Math.max(0, gross - discount);
  const netUnit = qty > 0 ? total / qty : 0;
  const discTxt = discount > 0 ? ` · Desconto: <span>${brl(discount)}</span>` : '';
  const fs = typeof finishedStockFor === 'function' ? finishedStockFor(val('vp')) : null;
  let stockTxt = '';
  if (fs) {
    const editing = EDIT.vendas ? S.sales.find(v => v.id === EDIT.vendas) : null;
    const avail = fs.stock + (editing && editing.product.toLowerCase() === fs.name.toLowerCase() ? Number(editing.qty) || 0 : 0);
    const cls = qty > avail ? 'neg' : avail > 0 ? 'pos' : 'warn';
    stockTxt = ` · Saldo acabado: <b class="${cls}">${num(avail)} ${esc(fs.unit)}</b>`;
  }
  el.innerHTML = `Total da venda: <b>${brl(total)}</b>${discTxt} · Valor líquido unitário: <span>${brl(netUnit)}/${unit}</span>${stockTxt}`;
}

function editSale(id) {
  EDIT.vendas = id;
  render();
  scrollTo(0, 0);
}

function addSale() {
  const product = val('vp').trim();
  const qty = nval('vq');
  const unitPrice = nval('vpv');
  const discount = nval('vdsc');
  if (!product || qty <= 0) return msg('Informe o produto e uma quantidade vendida maior que zero.');
  if (unitPrice < 0 || discount < 0) return msg('Preço unitário e desconto não podem ser negativos.');
  if (discount > qty * unitPrice) return msg('O desconto não pode ser maior que o valor bruto da venda.');

  const paid = val('vy') === '1';
  const payload = {
    date: val('vd') || today(),
    product,
    unit: val('vu').trim() || 'un',
    qty,
    unitPrice,
    discount,
    customer: val('vc').trim(),
    paid,
    due: paid ? '' : val('vv'),
    note: val('vo').trim()
  };

  if (EDIT.vendas) {
    const idx = S.sales.findIndex(v => v.id === EDIT.vendas);
    if (idx !== -1) S.sales[idx] = { ...S.sales[idx], ...payload };
    EDIT.vendas = null;
    save('Alterações salvas');
    return render();
  }

  S.sales.unshift({ id: uid(), ...payload });
  save();
  render();
}

function delSale(id) {
  if (!confirm('Excluir este registro de venda?')) return;
  S.sales = S.sales.filter(v => v.id !== id);
  if (EDIT.vendas === id) EDIT.vendas = null;
  save();
  render();
}

function toggleSalePaid(id) {
  const item = S.sales.find(v => v.id === id);
  if (!item) return;
  item.paid = !item.paid;
  save();
  render();
}

function saleStatusBadge(v) {
  if (v.paid) return '<span class="badge pos">Recebido</span>';
  if (v.due) {
    const st = dueStatus(v.due);
    return `<span class="badge ${st.cls}">A receber (${dt(v.due)})</span>`;
  }
  return '<span class="badge warn">A receber</span>';
}

function vendas() {
  const editing = EDIT.vendas ? S.sales.find(v => v.id === EDIT.vendas) : null;
  const period = fv();

  const totalPeriodo = sum(period, saleTotal);
  const recebidoPeriodo = sum(period.filter(v => v.paid), saleTotal);
  const aReceberPeriodoList = period.filter(v => !v.paid);
  const aReceberPeriodo = sum(aReceberPeriodoList, saleTotal);
  const aReceberGeralList = S.sales.filter(v => !v.paid);
  const aReceberGeral = sum(aReceberGeralList, saleTotal);

  const list = period
    .map(v => {
      const total = saleTotal(v);
      const statusText = v.paid ? 'Recebido' : `A receber ${v.due ? dt(v.due) : ''}`;
      return {
        v,
        total,
        search: [dt(v.date), v.product, v.customer || '', num(v.qty), punit(v), brl(total), statusText, v.note || '']
      };
    })
    .filter(item => filterText(item.search));

  const sorted = sortRows(list, 'vendas', {
    date: x => x.v.date,
    product: x => x.v.product || '',
    customer: x => x.v.customer || '',
    qty: x => Number(x.v.qty) || 0,
    unitPrice: x => Number(x.v.unitPrice) || 0,
    discount: x => Number(x.v.discount) || 0,
    total: x => x.total,
    paid: x => (x.v.paid ? 1 : 0)
  });

  const rows = sorted.map(({ v, total }) => `
    <tr>
      <td data-label="Data">${dt(v.date)}</td>
      <td data-label="Produto" class="card-title">${esc(v.product)}</td>
      <td data-label="Cliente">${esc(v.customer || '—')}</td>
      <td data-label="Qtd" class="r"><b>${num(v.qty)}</b> ${esc(punit(v))}</td>
      <td data-label="Unitário" class="r">${brl(v.unitPrice)}</td>
      <td data-label="Desconto" class="r">${Number(v.discount) > 0 ? brl(v.discount) : '—'}</td>
      <td data-label="Total" class="r"><b class="pos">${brl(total)}</b></td>
      <td data-label="Situação">${saleStatusBadge(v)}</td>
      <td data-label="Observação" class="cut" title="${esc(v.note || '')}">${esc(v.note || '—')}</td>
      <td class="act">
        ${!v.paid ? `<button class="s" onclick="toggleSalePaid('${v.id}')">Receber</button>` : ''}
        <button class="e" onclick="editSale('${v.id}')">Editar</button>
        <button class="x" onclick="delSale('${v.id}')">Excluir</button>
      </td>
    </tr>
  `);

  const footQty = typeof unitTotals === 'function' ? unitTotals(sorted.map(x => x.v), v => v.qty) : '';
  const footDiscount = sum(sorted, x => x.v.discount);
  const footTotal = sum(sorted, x => x.total);

  return `
    ${periodBar()}
    <div class="kpi-grid">
      <div class="kpi kpi-main"><small>Faturamento (período)</small><b class="pos">${brl(totalPeriodo)}</b><span class="sub">${period.length} ${period.length === 1 ? 'venda' : 'vendas'} no período</span></div>
      <div class="kpi"><small>Recebido no período</small><b>${brl(recebidoPeriodo)}</b></div>
      <div class="kpi"><small>A receber (período)</small><b class="${aReceberPeriodo > 0 ? 'warn' : ''}">${brl(aReceberPeriodo)}</b><span class="sub">${aReceberPeriodoList.length} ${aReceberPeriodoList.length === 1 ? 'venda em aberto' : 'vendas em aberto'}</span></div>
      <div class="kpi"><small>Total a receber (geral)</small><b class="${aReceberGeral > 0 ? 'warn' : ''}">${brl(aReceberGeral)}</b><span class="sub">${aReceberGeralList.length} ${aReceberGeralList.length === 1 ? 'título em aberto' : 'títulos em aberto'}</span></div>
    </div>
    <div class="card fc${editing ? ' editing' : ''}">
      <h2>${editing ? 'Editar venda' : 'Registrar venda'}</h2>
      <div class="grid">
        <div><label>Data</label><input id="vd" type="date" value="${editing ? esc(editing.date) : today()}"></div>
        <div><label>Produto</label><input id="vp" list="dl-products-sales" value="${editing ? esc(editing.product) : ''}" placeholder="Ex: Sacola 40 × 50 cm (Mesclado)" oninput="onSaleProductChange()"></div>
        <div><label>Unidade</label><input id="vu" value="${editing ? esc(punit(editing)) : 'pct'}" placeholder="pct, fardo, un, kg" oninput="prevSale()"></div>
        <div><label>Quantidade</label><input id="vq" type="number" min="0" step="any" value="${editing ? editing.qty : ''}" oninput="prevSale()"></div>
        <div><label>Preço unitário (R$)</label><input id="vpv" type="number" min="0" step="any" value="${editing ? editing.unitPrice : ''}" oninput="prevSale()"></div>
        <div><label>Desconto (R$)</label><input id="vdsc" type="number" min="0" step="any" value="${editing ? (editing.discount ?? 0) : 0}" oninput="prevSale()"></div>
        <div><label>Cliente</label><input id="vc" list="dl-customers" value="${editing ? esc(editing.customer || '') : ''}" placeholder="Nome do cliente"></div>
        <div>
          <label>Situação</label>
          <select id="vy" onchange="syncDue('vy','vv')">
            <option value="1"${!editing || editing.paid ? ' selected' : ''}>Recebido</option>
            <option value="0"${editing && !editing.paid ? ' selected' : ''}>A receber</option>
          </select>
        </div>
        <div><label>Vencimento (se a receber)</label><input id="vv" type="date" value="${editing && editing.due ? esc(editing.due) : ''}"></div>
        <div class="span2"><label>Observação</label><input id="vo" value="${editing ? esc(editing.note || '') : ''}" placeholder="Ex: Pedido #104, entrega programada, faturamento 15 dias"></div>
      </div>
      ${datalist('dl-products-sales', uniq([...S.products.map(p => p.name), ...S.productions.map(p => p.product), ...S.sales.map(v => v.product)]))}
      ${customerDatalist()}
      <div class="prev" id="pvs"></div>
      <div class="form-actions">
        <button class="p" onclick="addSale()">${editing ? 'Salvar alterações' : 'Registrar venda'}</button>
        ${editing ? `<button class="s" onclick="cancelEdit('vendas')">Cancelar</button>` : ''}
      </div>
      <div class="msg" id="msg"></div>
    </div>
    ${searchBar('Buscar produto, cliente, situação ou observação...')}
    ${mobileSort('vendas', [
      ['', 'Padrão (mais recentes)'],
      ['date:-1', 'Data (mais recente)'],
      ['date:1', 'Data (mais antiga)'],
      ['product:1', 'Produto (A–Z)'],
      ['customer:1', 'Cliente (A–Z)'],
      ['total:-1', 'Total (maior)'],
      ['paid:1', 'Situação (A receber primeiro)']
    ])}
    <div class="card tw tw-cards" tabindex="0" role="region" aria-label="Registros de vendas">
      <table>
        <thead>
          <tr>
            ${sortTh('vendas', 'date', 'Data')}
            ${sortTh('vendas', 'product', 'Produto')}
            ${sortTh('vendas', 'customer', 'Cliente')}
            ${sortTh('vendas', 'qty', 'Qtd', 'r')}
            ${sortTh('vendas', 'unitPrice', 'Unitário', 'r')}
            ${sortTh('vendas', 'discount', 'Desconto', 'r')}
            ${sortTh('vendas', 'total', 'Total', 'r')}
            ${sortTh('vendas', 'paid', 'Situação')}
            <th scope="col">Observação</th>
            <th scope="col" class="act"></th>
          </tr>
        </thead>
        <tbody>
          ${rows.join('') || emptyRow(10, 'Nenhuma venda registrada no período.', true)}
        </tbody>
        ${sorted.length ? `
          <tfoot>
            <tr>
              <td colspan="3" class="tfoot-title">Total (${sorted.length} ${sorted.length === 1 ? 'venda' : 'vendas'})</td>
              <td data-label="Qtd total" class="r">${footQty}</td>
              <td class="tfoot-spacer"></td>
              <td data-label="Desconto total" class="r">${footDiscount > 0 ? brl(footDiscount) : '—'}</td>
              <td data-label="Total vendas" class="r">${brl(footTotal)}</td>
              <td colspan="3" class="tfoot-spacer"></td>
            </tr>
          </tfoot>
        ` : ''}
      </table>
    </div>
  `;
}
