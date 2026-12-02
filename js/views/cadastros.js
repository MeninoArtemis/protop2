/* EXPORTAÇÃO PARA PLANILHA E BACKUP JSON */
function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function exportCsv() {
  if (typeof API_READY !== 'undefined' && API_READY) return downloadApiBackup('csv');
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
    rows.push(['Produção', dt(p.date), p.product, `${prodLine(p)} — ${p.area}`, fnum(p.qty), '', '', [punit(p), Number(p.goal) > 0 ? `Meta ${fnum(p.goal)}` : ''].filter(Boolean).join(' · ')]);
  });

  S.sales.forEach(v => {
    rows.push(['Venda', dt(v.date), v.product, punit(v), fnum(v.qty), fnum(v.unitPrice), fnum(saleTotal(v)), `${v.customer || '—'} (${v.paid ? 'Recebido' : 'A receber'})`]);
  });

  S.expenses.forEach(x => {
    const tipo = expKind(x) === 'investimento' ? 'Investimento' : 'Gasto Operacional';
    rows.push([tipo, dt(x.date), x.desc, x.cat, '', '', fnum(x.val), x.paid ? 'Pago' : 'A pagar']);
  });

  (S.partnerCredits || []).forEach(c => {
    rows.push(['Crédito de Sócio', dt(c.date), c.desc, c.partner || 'Sócio', '', '', fnum(c.val), 'Aporte']);
  });

  const csv = '\ufeff' + rows.map(r => r.map(q).join(';')).join('\n');
  downloadFile(`gastos-fabrica-${today()}.csv`, csv, 'text/csv;charset=utf-8;');
}

function exportJson() {
  if (typeof API_READY !== 'undefined' && API_READY) return downloadApiBackup('json');
  downloadFile(`backup-fabrica-${today()}.json`, JSON.stringify(S, null, 2), 'application/json');
}

function importJson(input) {
  const file = input.files[0];
  if (!file) return;
  if (typeof API_READY !== 'undefined' && API_READY) {
    importApiBackup(file).finally(() => { input.value = ''; });
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (applyImportedState(parsed, `JSON importado: ${file.name}`) && dbFileHandle) {
        writeDbFile();
      }
    } catch (_) {
      alert('Erro ao ler o arquivo JSON.');
    }
    input.value = '';
  };
  reader.readAsText(file);
}

function cadastros() {
  return `
    <div class="card">
      <h2>Exportar planilha (CSV) e backup JSON</h2>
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
          <p class="hint" style="margin:10px 0 0">O arquivo selecionado será importado para o servidor e substituirá os dados operacionais atuais.</p>
          <button class="s" style="margin-top:12px" onclick="migrateLocalData()">Migrar dados deste navegador</button>
        </div>
      </div>
      <p class="hint" style="margin:12px 0 0">Cada aba operacional (Estoque materiais, Compras, Consumo, Aparas e perdas, Produção, Vendas, Gastos gerais e Crédito de sócio) agora possui seu próprio cadastro independente.</p>
    </div>
  `;
}
