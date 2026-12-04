import type { IconName } from '@/components/atoms/Icon';

export const THEME_KEY = 'fabrica-gastos-theme';

export const SIDEBAR_COLLAPSED_KEY = 'fabrica-gastos-sidebar-collapsed';

export const SESSION_COOKIE_NAME = 'factory_session';

export const SESSION_MAX_AGE_SECONDS = 3600;

export type TabKey =
  | 'dashboard'
  | 'materials'
  | 'material-entries'
  | 'material-consumptions'
  | 'material-losses'
  | 'productions'
  | 'sales'
  | 'expenses'
  | 'partner-credits'
  | 'cashflow'
  | 'backups'
  | 'audit-logs';

export type NavGroupKey =
  | 'overview'
  | 'inventory'
  | 'operations'
  | 'finance'
  | 'system';

export interface NavGroupDefinition {
  readonly key: NavGroupKey;
  readonly label: string;
}

export const NAV_GROUPS: readonly NavGroupDefinition[] = [
  { key: 'overview', label: 'Visão Geral' },
  { key: 'inventory', label: 'Estoque' },
  { key: 'operations', label: 'Produção & Vendas' },
  { key: 'finance', label: 'Financeiro' },
  { key: 'system', label: 'Sistema' },
] as const;

export interface TabDefinition {
  readonly key: TabKey;
  readonly label: string;
  readonly href: `/${TabKey}`;
  readonly stage: 2 | 3 | 4;
  readonly group: NavGroupKey;
  readonly icon: IconName;
}

export const TABS: readonly TabDefinition[] = [
  { key: 'dashboard', label: 'Painel', href: '/dashboard', stage: 4, group: 'overview', icon: 'dashboard' },
  { key: 'materials', label: 'Estoque materiais', href: '/materials', stage: 2, group: 'inventory', icon: 'materials' },
  { key: 'material-entries', label: 'Compras / Entradas', href: '/material-entries', stage: 2, group: 'inventory', icon: 'entries' },
  { key: 'material-consumptions', label: 'Consumo', href: '/material-consumptions', stage: 2, group: 'inventory', icon: 'consumption' },
  { key: 'material-losses', label: 'Aparas e perdas', href: '/material-losses', stage: 2, group: 'inventory', icon: 'losses' },
  { key: 'productions', label: 'Produção', href: '/productions', stage: 3, group: 'operations', icon: 'production' },
  { key: 'sales', label: 'Vendas', href: '/sales', stage: 3, group: 'operations', icon: 'sales' },
  { key: 'expenses', label: 'Gastos gerais', href: '/expenses', stage: 4, group: 'finance', icon: 'expenses' },
  { key: 'partner-credits', label: 'Crédito de sócio', href: '/partner-credits', stage: 4, group: 'finance', icon: 'partner' },
  { key: 'cashflow', label: 'Caixa e contas', href: '/cashflow', stage: 4, group: 'finance', icon: 'cashflow' },
  { key: 'backups', label: 'Planilha e backup', href: '/backups', stage: 4, group: 'system', icon: 'backup' },
  { key: 'audit-logs', label: 'Histórico', href: '/audit-logs', stage: 4, group: 'system', icon: 'history' },
] as const;
