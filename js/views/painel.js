/* PAINEL */
function painel() {
  const e = fe(), c = fc(), l = fl(), x = fx(), v = fv(), cr = fcr();
  const gastoCompras = sum(e, entryTotal);
  const custoConsumo = sum(c, a => a.cost);
  const custoPerdas = sum(l, a => a.cost);
  const perdasReap = sum(l.filter(a => a.kind === 'reaproveitavel'), a => a.cost);
  const perdasDef = custoPerdas - perdasReap;
  const gastosOperacionais = sum(x.filter(a => expKind(a) === 'operacional'), a => a.val);
  const investimentos = sum(x.filter(a => expKind(a) === 'investimento'), a => a.val);
  const creditoSocio = sum(cr, a => a.val);
  const gastoFabrica = custoConsumo + custoPerdas + gastosOperacionais;
  const faturamento = sum(v, saleTotal);
  const resultado = faturamento - gastoFabrica;
  const saldoComSocio = resultado + creditoSocio - investimentos;
  const aReceber = sum(S.sales.filter(i => !i.paid), saleTotal);
  const valorEstoque = sum(S.materials, m => matStats(m.id).stockValue);
  const aPagar = sum(S.entries.filter(i => !i.paid), entryTotal) + sum(S.expenses.filter(i => !i.paid), i => i.val);
  const todayIso = today();
  const overduePayables = [...S.entries.filter(i => !i.paid), ...S.expenses.filter(i => !i.paid)].filter(i => i.due && i.due < todayIso);
  const overdueReceivables = S.sales.filter(i => !i.paid && i.due && i.due < todayIso);
  const overduePayablesTotal = sum(S.entries.filter(i => !i.paid && i.due && i.due < todayIso), entryTotal)
    + sum(S.expenses.filter(i => !i.paid && i.due && i.due < todayIso), i => i.val);
  const low = S.materials.filter(m => (Number(m.min) || 0) > 0 && matStats(m.id).stock <= Number(m.min));
  const pr = fp();
  const goalProgress = new Map();
  pr.filter(p => Number(p.goal) > 0).forEach(p => {
    const key = `${p.product} (${punit(p)})`;
    const current = goalProgress.get(key) || { qty: 0, goal: 0 };
    current.qty += Number(p.qty) || 0;
    current.goal += Number(p.goal) || 0;
    goalProgress.set(key, current);
  });
  const goalAttainment = [...goalProgress].map(([product, values]) => ({
    product,
    percent: values.goal ? values.qty / values.goal * 100 : 0
  }));
  const pUnits = new Set(pr.map(punit));
  const pFmt = pUnits.size === 1 ? n => `${num(n)} ${esc([...pUnits][0])}` : num;
  const pLabel = (a, txt) => (pUnits.size > 1 ? `${txt} (${punit(a)})` : txt);

  const pctPerda = custoConsumo > 0
    ? `${(custoPerdas / custoConsumo * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do consumo · Definitiva: ${brl(perdasDef)}`
    : 'Sem consumo registrado no período';
  const margemSub = faturamento > 0
    ? `Margem de ${(resultado / faturamento * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% sobre vendas`
    : 'Sem vendas no período';
  const gastoSub = investimentos > 0 ? `+ ${brl(investimentos)} em investimentos` : 'Operação sem investimentos no período';

  return `
    ${periodBar(`<button class="s bar-end" onclick="print()">${icon('print')} Imprimir / Salvar PDF</button>`)}
    <div class="kpi-grid">
      <div class="kpi kpi-main"><small>Faturamento (período)</small><b class="pos">${brl(faturamento)}</b><span class="sub">${v.length} ${v.length === 1 ? 'venda' : 'vendas'}</span></div>
      <div class="kpi kpi-main"><small>Gasto da fábrica (período)</small><b class="neg">${brl(gastoFabrica)}</b><span class="sub">${gastoSub}</span></div>
      <div class="kpi">
        <small>Resultado operacional</small>
        <b class="${resultado >= 0 ? 'pos' : 'neg'}">${brl(resultado)}</b>
        <span class="sub">${margemSub}</span>
      </div>
      <div class="kpi">
        <small>Crédito de sócio (período)</small>
        <b class="pos">${brl(creditoSocio)}</b>
        <span class="sub">${cr.length} ${cr.length === 1 ? 'aporte' : 'aportes'} · Caixa c/ sócio e invest.: ${brl(saldoComSocio)}</span>
      </div>
      <div class="kpi"><small>Contas a receber</small><b class="${aReceber > 0 ? 'warn' : ''}">${brl(aReceber)}</b></div>
      <div class="kpi"><small>Consumo de material</small><b>${brl(custoConsumo)}</b></div>
      <div class="kpi">
        <small>Aparas e perdas de material</small>
        <b class="neg">${brl(custoPerdas)}</b>
        <span class="sub">${pctPerda}</span>
      </div>
      <div class="kpi"><small>Gastos operacionais</small><b>${brl(gastosOperacionais)}</b></div>
      <div class="kpi"><small>Investimentos</small><b class="warn">${brl(investimentos)}</b></div>
      <div class="kpi"><small>Compras de material</small><b>${brl(gastoCompras)}</b></div>
      <div class="kpi"><small>Saldo em estoque (custo)</small><b>${brl(valorEstoque)}</b></div>
      <div class="kpi"><small>Contas a pagar</small><b>${brl(aPagar)}</b></div>
    </div>
    ${low.length ? `
      <div class="alert-card" role="alert">
        <div class="alert-head">${icon('alert')}<span>Material abaixo do mínimo</span></div>
        <div class="alert-tags">${low.map(m => `<span class="alert-tag"><strong>${esc(m.name)}</strong> ${num(matStats(m.id).stock)} ${esc(m.unit)} (mín. ${num(m.min)})</span>`).join('')}</div>
      </div>
    ` : ''}
    ${overduePayables.length || overdueReceivables.length ? `
      <div class="alert-card alert-danger" role="alert">
        <div class="alert-head">${icon('alert')}<span>Há cobranças ou pagamentos vencidos</span></div>
        <div class="alert-tags">
          ${overduePayables.length ? `<span class="alert-tag"><strong>A pagar:</strong> ${overduePayables.length} · ${brl(overduePayablesTotal)}</span>` : ''}
          ${overdueReceivables.length ? `<span class="alert-tag"><strong>A receber:</strong> ${overdueReceivables.length} · ${brl(sum(overdueReceivables, saleTotal))}</span>` : ''}
          <button class="s btn-sm" type="button" onclick="go('contas')">Abrir fluxo de caixa</button>
        </div>
      </div>
    ` : ''}
    <div class="cols">
      <div class="card"><h2>Produção por linha (Linha 1 × Linha 2)</h2>${topBars(pr, a => pLabel(a, prodLine(a)), a => a.qty, pFmt)}</div>
      <div class="card"><h2>Produção por produto</h2>${topBars(pr, a => pLabel(a, a.product), a => a.qty, pFmt)}</div>
      <div class="card"><h2>Vendas por produto</h2>${topBars(v, a => a.product, saleTotal)}</div>
      <div class="card"><h2>Vendas por cliente</h2>${topBars(v, a => a.customer || 'Sem cliente', saleTotal)}</div>
      <div class="card"><h2>Aparas e perdas por motivo</h2>${topBars(l, a => a.reason, a => a.cost)}</div>
      <div class="card"><h2>Consumo por setor / linha</h2>${topBars(c, a => a.area, a => a.cost)}</div>
      <div class="card"><h2>Produção por setor / máquina</h2>${topBars(pr, a => pLabel(a, a.area), a => a.qty, pFmt)}</div>
      <div class="card"><h2>Atingimento de metas por produto</h2>${goalAttainment.length ? topBars(goalAttainment, a => a.product, a => a.percent, n => `${num(n)}%`) : '<p class="empty">Registre metas de produção para acompanhar este indicador.</p>'}</div>
    </div>
  `;
}
