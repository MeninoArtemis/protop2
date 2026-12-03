const AUDIT_ENTITIES = [
  ['', 'Todas as áreas'], ['materials', 'Materiais'], ['material-entries', 'Compras'],
  ['material-consumptions', 'Consumos'], ['material-losses', 'Perdas'], ['products', 'Produtos'],
  ['productions', 'Produção'], ['sales', 'Vendas'], ['expenses', 'Despesas'],
  ['partner-credits', 'Créditos de sócio'], ['users', 'Usuários'], ['backups', 'Backups']
];

const auditActionLabel = action => ({
  create: 'Cadastro', update: 'Edição', delete: 'Exclusão', 'toggle-paid': 'Pagamento atualizado',
  import: 'Importação de backup', reset: 'Limpeza de dados'
}[action] || action);

function auditLogRows() {
  const rows = AUDIT_LOGS_DATA.filter(log => filterText([
    log.entity, log.action, log.actor?.name, log.actor?.email, log.entityId,
    JSON.stringify(log.changes || {})
  ]));
  const actionText = action => auditActionLabel(action);
  return rows.map(log => `
    <article class="audit-row">
      <header><div><strong>${esc(actionText(log.action))}</strong><span class="badge">${esc(AUDIT_ENTITIES.find(([key]) => key === log.entity)?.[1] || log.entity)}</span></div>
        <time datetime="${esc(log.createdAt)}">${new Date(log.createdAt).toLocaleString('pt-BR')}</time></header>
      <p>Por <strong>${esc(log.actor?.name || 'Usuário removido')}</strong>${log.actor?.email ? ` · ${esc(log.actor.email)}` : ''}</p>
      ${log.entityId ? `<small>Registro: ${esc(log.entityId)}</small>` : ''}
      ${log.changes && Object.keys(log.changes).length ? `<details><summary>Ver dados enviados</summary><pre>${esc(JSON.stringify(log.changes, null, 2))}</pre></details>` : ''}
    </article>`).join('') || '<div class="empty">Nenhuma alteração encontrada neste período.</div>';
}

async function loadAuditLogs() {
  const target = $('#audit-log-list');
  if (!target) return;
  const query = new URLSearchParams({ limit: '200' });
  if (P.from) query.set('from', P.from);
  if (P.to) query.set('to', P.to);
  if (AUDIT_ENTITY_FILTER) query.set('entity', AUDIT_ENTITY_FILTER);
  const key = query.toString();
  if (key === AUDIT_LOGS_QUERY) {
    target.innerHTML = auditLogRows();
    return;
  }
  target.textContent = 'Carregando histórico…';
  try {
    AUDIT_LOGS_DATA = await apiRequest(`/audit-logs?${key}`);
    AUDIT_LOGS_QUERY = key;
    target.innerHTML = auditLogRows();
  } catch (error) {
    target.textContent = `Não foi possível carregar o histórico. ${error.message}`;
  }
}

function auditoria() {
  setTimeout(loadAuditLogs, 0);
  return `
    ${periodBar()}
    <div class="bar audit-toolbar">
      <label for="audit-entity">Área</label>
      <select id="audit-entity" onchange="AUDIT_ENTITY_FILTER=this.value;AUDIT_LOGS_QUERY='';render()">
        ${AUDIT_ENTITIES.map(([key, label]) => `<option value="${esc(key)}"${AUDIT_ENTITY_FILTER === key ? ' selected' : ''}>${esc(label)}</option>`).join('')}
      </select>
      <span class="hint">Mostrando até 200 alterações mais recentes.</span>
    </div>
    ${searchBar('Buscar usuário, ação ou registro...')}
    <section id="audit-log-list" class="audit-list" aria-live="polite" aria-label="Alterações registradas"></section>
  `;
}
