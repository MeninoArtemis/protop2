export type DueBadgeTone = 'pos' | 'neg' | 'warn' | 'muted';

export interface DueStatusInfo {
  label: 'Vencida' | 'Vence hoje' | 'Em dia' | 'Sem data';
  cls: DueBadgeTone;
  rank: 0 | 1 | 2 | 3;
}

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const numberFormatter = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 2,
});

function toSafeNumber(value: number | string | null | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCurrency(value: number | string | null | undefined): string {
  return currencyFormatter.format(toSafeNumber(value)).replace(/\u00a0/g, ' ');
}

export function formatNumber(value: number | string | null | undefined): string {
  return numberFormatter.format(toSafeNumber(value));
}

export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayIso(): string {
  return formatIsoDate(new Date());
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const datePart = iso.slice(0, 10);
  return datePart.split('-').reverse().join('/');
}

export function getDueStatus(
  due: string | null | undefined,
  refToday: string = todayIso(),
): DueStatusInfo {
  if (!due) {
    return { label: 'Sem data', cls: 'muted', rank: 3 };
  }
  const iso = due.slice(0, 10);
  if (iso < refToday) {
    return { label: 'Vencida', cls: 'neg', rank: 0 };
  }
  if (iso === refToday) {
    return { label: 'Vence hoje', cls: 'warn', rank: 1 };
  }
  return { label: 'Em dia', cls: 'pos', rank: 2 };
}
