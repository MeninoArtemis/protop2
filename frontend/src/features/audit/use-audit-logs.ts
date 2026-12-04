'use client';

import { useQuery } from '@tanstack/react-query';
import type { PeriodRange } from '@/features/shell/period-context';
import { apiFetch } from '@/lib/api-client';
import type { AuditLogDto } from '@/types/contracts';

export const AUDIT_LOGS_QUERY_KEY = ['audit-logs'] as const;

export const AUDIT_ENTITIES = [
  { key: '', label: 'Todas as áreas' },
  { key: 'materials', label: 'Materiais' },
  { key: 'material-entries', label: 'Compras' },
  { key: 'material-consumptions', label: 'Consumos' },
  { key: 'material-losses', label: 'Perdas' },
  { key: 'products', label: 'Produtos' },
  { key: 'productions', label: 'Produção' },
  { key: 'sales', label: 'Vendas' },
  { key: 'expenses', label: 'Despesas' },
  { key: 'partner-credits', label: 'Créditos de sócio' },
  { key: 'users', label: 'Usuários' },
  { key: 'backups', label: 'Backups' },
] as const;

const AUDIT_ACTION_LABELS: Record<string, string> = {
  create: 'Cadastro',
  update: 'Edição',
  delete: 'Exclusão',
  'toggle-paid': 'Pagamento atualizado',
  import: 'Importação de backup',
  reset: 'Limpeza de dados',
};

export function getAuditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

export function getAuditEntityLabel(entity: string): string {
  return AUDIT_ENTITIES.find((item) => item.key === entity)?.label ?? entity;
}

export function useAuditLogs(
  period: PeriodRange,
  entity = '',
  limit = 200,
) {
  return useQuery({
    queryKey: [
      ...AUDIT_LOGS_QUERY_KEY,
      period.from,
      period.to,
      entity,
      limit,
    ],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(limit) });
      if (period.from) params.set('from', period.from);
      if (period.to) params.set('to', period.to);
      if (entity) params.set('entity', entity);
      return apiFetch<AuditLogDto[]>(`audit-logs?${params.toString()}`);
    },
  });
}
