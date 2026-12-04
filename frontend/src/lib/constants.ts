export const THEME_KEY = 'fabrica-gastos-theme';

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

export interface TabDefinition {
  readonly key: TabKey;
  readonly label: string;
  readonly href: `/${TabKey}`;
  readonly stage: 2 | 3 | 4;
}

export const TABS: readonly TabDefinition[] = [
  { key: 'dashboard', label: 'Painel', href: '/dashboard', stage: 4 },
  { key: 'materials', label: 'Estoque materiais', href: '/materials', stage: 2 },
  { key: 'material-entries', label: 'Compras / Entradas', href: '/material-entries', stage: 2 },
  { key: 'material-consumptions', label: 'Consumo', href: '/material-consumptions', stage: 2 },
  { key: 'material-losses', label: 'Aparas e perdas', href: '/material-losses', stage: 2 },
  { key: 'productions', label: 'Produção', href: '/productions', stage: 3 },
  { key: 'sales', label: 'Vendas', href: '/sales', stage: 3 },
  { key: 'expenses', label: 'Gastos gerais', href: '/expenses', stage: 4 },
  { key: 'partner-credits', label: 'Crédito de sócio', href: '/partner-credits', stage: 4 },
  { key: 'cashflow', label: 'Caixa e contas', href: '/cashflow', stage: 4 },
  { key: 'backups', label: 'Planilha e backup', href: '/backups', stage: 4 },
  { key: 'audit-logs', label: 'Histórico', href: '/audit-logs', stage: 4 },
] as const;
