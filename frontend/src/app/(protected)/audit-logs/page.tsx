'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/atoms/Badge';
import { Select } from '@/components/atoms/Select';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  AUDIT_ENTITIES,
  getAuditActionLabel,
  getAuditEntityLabel,
  useAuditLogs,
} from '@/features/audit/use-audit-logs';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';

function formatDateTimePtBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString('pt-BR');
}

export default function AuditLogsPage() {
  const { period, setPeriod } = usePeriod();
  const [entity, setEntity] = useState('');
  const [search, setSearch] = useState('');

  const auditLogsQuery = useAuditLogs(period, entity, 200);
  const logs = useMemo(() => auditLogsQuery.data ?? [], [auditLogsQuery.data]);

  const filteredLogs = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return logs;
    }

    return logs.filter((log) => {
      const searchable = [
        log.entity,
        getAuditEntityLabel(log.entity),
        log.action,
        getAuditActionLabel(log.action),
        log.actor?.name ?? '',
        log.actor?.email ?? '',
        log.entityId ?? '',
        JSON.stringify(log.changes ?? {}),
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [logs, search]);

  const errorMessage = auditLogsQuery.isError
    ? translateApiError(auditLogsQuery.error)
    : null;

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <div className="bar audit-toolbar">
        <label htmlFor="audit-entity">Área</label>
        <Select
          id="audit-entity"
          value={entity}
          onChange={(event) => setEntity(event.target.value)}
        >
          {AUDIT_ENTITIES.map((item) => (
            <option key={item.key || 'all'} value={item.key}>
              {item.label}
            </option>
          ))}
        </Select>
        <span className="hint">Mostrando até 200 alterações mais recentes.</span>
      </div>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Buscar usuário, ação ou registro..."
      />

      <section
        id="audit-log-list"
        className="audit-list"
        aria-live="polite"
        aria-label="Alterações registradas"
      >
        {errorMessage ? (
          <div className="alert-card alert-danger" role="alert">
            <div className="alert-head" style={{ marginBottom: 0 }}>
              <span>Não foi possível carregar o histórico. {errorMessage}</span>
            </div>
          </div>
        ) : auditLogsQuery.isLoading ? (
          <div className="empty">Carregando histórico…</div>
        ) : filteredLogs.length === 0 ? (
          <div className="empty">Nenhuma alteração encontrada neste período.</div>
        ) : (
          filteredLogs.map((log) => {
            const hasChanges =
              log.changes !== null && Object.keys(log.changes).length > 0;

            return (
              <article className="audit-row" key={log.id}>
                <header>
                  <div>
                    <strong>{getAuditActionLabel(log.action)}</strong>
                    <Badge>{getAuditEntityLabel(log.entity)}</Badge>
                  </div>
                  <time dateTime={log.createdAt}>
                    {formatDateTimePtBr(log.createdAt)}
                  </time>
                </header>
                <p>
                  Por <strong>{log.actor?.name || 'Usuário removido'}</strong>
                  {log.actor?.email ? ` · ${log.actor.email}` : ''}
                </p>
                {log.entityId ? <small>Registro: {log.entityId}</small> : null}
                {hasChanges ? (
                  <details>
                    <summary>Ver dados enviados</summary>
                    <pre>{JSON.stringify(log.changes, null, 2)}</pre>
                  </details>
                ) : null}
              </article>
            );
          })
        )}
      </section>
    </>
  );
}
