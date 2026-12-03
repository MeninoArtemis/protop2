/* EXPORTAÇÃO PARA PLANILHA E BACKUP JSON */
function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCsv() {
  if (typeof API_READY !== 'undefined' && API_READY) return downloadApiBackup('csv');
  const fnum = n => (Number(n) || 0).toFixed(2).replace('.', ',');
  const q = v => {
    let value = String(v ?? '');
    if (typeof v === 'string' && /^[\t\r ]*[=+\-@]/.test(value)) value = `'${value}`;
    return `"${value.replace(/"/g, '""')}"`;
  };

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

function backupImportPreview(parsed, filename) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('O arquivo precisa conter um objeto JSON.');
  }
  const sections = [
    ['materials', 'materiais'], ['entries', 'compras'], ['consumptions', 'consumos'],
    ['losses', 'perdas'], ['products', 'produtos'], ['productions', 'produções'],
    ['sales', 'vendas'], ['expenses', 'despesas'], ['partnerCredits', 'créditos de sócio']
  ];
  for (const [key] of sections) {
    if (parsed[key] !== undefined && !Array.isArray(parsed[key])) {
      throw new Error(`A seção "${key}" deve ser uma lista.`);
    }
  }
  const materialIds = new Set((parsed.materials || []).filter(item => item && typeof item === 'object').map(item => item.id).filter(Boolean));
  const validateRow = {
    materials: row => typeof row.name === 'string' && row.name.trim() ? '' : 'nome do material ausente',
    entries: row => !materialIds.has(row.materialId || row.mid) ? 'referência de material não encontrada' : !((Number(row.quantity ?? row.qty) || 0) > 0) ? 'quantidade inválida' : !Number.isFinite(Number(row.unitCost ?? row.unit)) || Number(row.unitCost ?? row.unit) < 0 ? 'custo unitário inválido' : '',
    consumptions: row => !materialIds.has(row.materialId || row.mid) ? 'referência de material não encontrada' : !((Number(row.quantity ?? row.qty) || 0) > 0) ? 'quantidade inválida' : '',
    losses: row => !materialIds.has(row.materialId || row.mid) ? 'referência de material não encontrada' : !((Number(row.quantity ?? row.qty) || 0) > 0) ? 'quantidade inválida' : '',
    products: row => typeof row.name === 'string' && row.name.trim() ? '' : 'nome do produto ausente',
    productions: () => '',
    sales: () => '',
    expenses: () => '',
    partnerCredits: () => ''
  };
  const errors = [];
  const rows = sections.map(([key, label]) => {
    const items = parsed[key] || [];
    const invalid = items.reduce((count, item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        errors.push(`${label}, linha ${index + 1}: registro não é um objeto`);
        return count + 1;
      }
      const issue = validateRow[key](item);
      if (issue) {
        errors.push(`${label}, linha ${index + 1}: ${issue}`);
        return count + 1;
      }
      return count;
    }, 0);
    return `${label}: ${items.length - invalid} válidos${invalid ? ` · ${invalid} com erro` : ''}`;
  });
  const total = sections.reduce((count, [key]) => count + (parsed[key] || []).length, 0);
  const stockByMaterial = new Map();
  (parsed.materials || []).forEach(item => stockByMaterial.set(item.id, { name: item.name || item.id, quantity: 0 }));
  [['entries', 1], ['consumptions', -1], ['losses', -1]].forEach(([key, direction]) => {
    (parsed[key] || []).forEach(item => {
      if (!item || typeof item !== 'object') return;
      const id = item.materialId || item.mid;
      const stock = stockByMaterial.get(id);
      if (stock) stock.quantity += direction * (Number(item.quantity ?? item.qty) || 0);
    });
  });
  for (const stock of stockByMaterial.values()) {
    const rounded = Math.round(stock.quantity * 1000) / 1000;
    if (rounded < 0) errors.push(`Estoque de ${stock.name}: o backup resultaria em ${rounded} unidades.`);
  }
  (parsed.sales || []).forEach((sale, index) => {
    if (!sale || typeof sale !== 'object') return;
    if (sale.unitPrice === undefined || sale.unitPrice === null) return;
    const quantity = Number(sale.quantity ?? sale.qty) || 0;
    const unitPrice = Number(sale.unitPrice) || 0;
    const discount = Number(sale.discount) || 0;
    if (discount > quantity * unitPrice) errors.push(`Vendas, linha ${index + 1}: desconto maior que o total da venda.`);
  });
  const preview = `Prévia do backup: ${filename}\n${rows.join('\n')}\nTotal de registros: ${total}`;
  if (errors.length) {
    alert(`${preview}\n\nCorrija os erros antes de importar:\n${errors.slice(0, 12).join('\n')}${errors.length > 12 ? `\n… e mais ${errors.length - 12} erro(s)` : ''}`);
    return false;
  }
  return confirm(`${preview}\n\nA importação substituirá os dados operacionais atuais. Deseja continuar?`);
}

async function importJson(input) {
  const file = input.files[0];
  if (!file) return;
  const status = document.getElementById('import-status');
  input.disabled = true;
  if (status) status.textContent = 'Validando backup…';
  if (file.size > 25 * 1024 * 1024) {
    alert('O backup excede o limite de 25 MB.');
    input.value = '';
    input.disabled = false;
    if (status) status.textContent = 'O arquivo excede o limite de 25 MB.';
    return;
  }
  try {
    const parsed = JSON.parse(await file.text());
    if (!backupImportPreview(parsed, file.name)) {
      if (status) status.textContent = 'Importação cancelada.';
      return;
    }
    if (status) status.textContent = 'Importando backup…';
    if (typeof API_READY !== 'undefined' && API_READY) {
      await importApiBackup(parsed, file.name);
    } else if (applyImportedState(parsed, `JSON importado: ${file.name}`) && dbFileHandle) {
      await writeDbFile();
    }
    if (status) status.textContent = 'Backup importado com sucesso.';
  } catch (error) {
    if (status) status.textContent = 'Falha ao importar o backup.';
    alert(error instanceof SyntaxError ? 'O arquivo não contém JSON válido.' : `Não foi possível importar o backup. ${error.message}`);
  } finally {
    input.value = '';
    input.disabled = false;
  }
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
          <p id="import-status" class="hint" role="status" aria-live="polite"></p>
          <p class="hint" style="margin:10px 0 0">O arquivo selecionado será importado para o servidor e substituirá os dados operacionais atuais.</p>
          <button class="s" style="margin-top:12px" onclick="migrateLocalData()">Migrar dados deste navegador</button>
        </div>
      </div>
      <p class="hint" style="margin:12px 0 0">Cada aba operacional (Estoque materiais, Compras, Consumo, Aparas e perdas, Produção, Vendas, Gastos gerais e Crédito de sócio) agora possui seu próprio cadastro independente.</p>
    </div>
    <div class="card danger-zone">
      <h2>Apagar dados operacionais</h2>
      <p class="hint">Remove materiais, compras, produção, vendas, despesas e demais registros operacionais. Usuários e sessões de acesso são preservados.</p>
      <button class="x" type="button" onclick="clearAll()">Apagar todos os dados</button>
    </div>
  `;
}
