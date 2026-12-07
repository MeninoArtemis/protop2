import { formatNumber } from '@/lib/formatters';

export interface UnitGoalBucket {
  goal: number;
  qty: number;
}

export type UnitGoalsMap = Record<string, UnitGoalBucket>;

export interface GoalTrackableItem {
  unit?: string | null;
  quantity: number | null | undefined;
  goal?: number | null;
}

export interface SalePreviewInput {
  qty: number;
  unitPrice: number;
  discount: number;
  finishedStock?: number | null;
  editingSameProductQty?: number;
}

export interface SalePreviewResult {
  gross: number;
  total: number;
  netUnit: number;
  availableFinished: number | null;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

function normalizeUnit(unit: string | null | undefined): string {
  const trimmed = String(unit ?? '').trim();
  return trimmed || 'un';
}

function toFiniteNumber(value: number | null | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function goalPct(
  qty: number | null | undefined,
  goal: number | null | undefined,
): number | null {
  const safeGoal = toFiniteNumber(goal);
  if (safeGoal <= 0) {
    return null;
  }
  const safeQty = toFiniteNumber(qty);
  return Math.round((safeQty / safeGoal) * 100);
}

export function unitTotals<T>(
  items: readonly T[],
  getUnit: (item: T) => string | null | undefined,
  getQty: (item: T) => number | null | undefined,
): string {
  const totals = new Map<string, number>();

  for (const item of items) {
    const unit = normalizeUnit(getUnit(item));
    const next = (totals.get(unit) ?? 0) + toFiniteNumber(getQty(item));
    totals.set(unit, next);
  }

  if (totals.size === 0) {
    return '0';
  }

  return [...totals.entries()]
    .map(([unit, value]) => `${formatNumber(round3(value))} ${unit}`)
    .join(' · ');
}

export function unitGoals(items: readonly GoalTrackableItem[]): UnitGoalsMap {
  const map: UnitGoalsMap = {};

  for (const item of items) {
    const goal = toFiniteNumber(item.goal);
    if (goal <= 0) {
      continue;
    }

    const unit = normalizeUnit(item.unit);
    if (!map[unit]) {
      map[unit] = { goal: 0, qty: 0 };
    }
    map[unit].goal = round3(map[unit].goal + goal);
    map[unit].qty = round3(map[unit].qty + toFiniteNumber(item.quantity));
  }

  return map;
}

export function goalsText(goalsMap: UnitGoalsMap): string {
  const entries = Object.entries(goalsMap);
  if (entries.length === 0) {
    return '—';
  }

  return entries
    .map(([unit, bucket]) => `${formatNumber(bucket.goal)} ${unit}`)
    .join(' · ');
}

export function attainText(goalsMap: UnitGoalsMap): string {
  const entries = Object.entries(goalsMap).map(
    ([unit, bucket]) =>
      [unit, Math.round((bucket.qty / bucket.goal) * 100)] as const,
  );

  if (entries.length === 0) {
    return '—';
  }

  if (entries.length === 1) {
    return `${formatNumber(entries[0][1])}%`;
  }

  return entries
    .map(([unit, pct]) => `${formatNumber(pct)}% ${unit}`)
    .join(' · ');
}

export function calcSalePreview({
  qty,
  unitPrice,
  discount,
  finishedStock = null,
  editingSameProductQty = 0,
}: SalePreviewInput): SalePreviewResult {
  const safeQty = Math.max(0, toFiniteNumber(qty));
  const safeUnitPrice = Math.max(0, toFiniteNumber(unitPrice));
  const safeDiscount = Math.max(0, toFiniteNumber(discount));

  const gross = round2(safeQty * safeUnitPrice);
  const total = round2(Math.max(0, gross - safeDiscount));
  const netUnit = safeQty > 0 ? total / safeQty : 0;

  const availableFinished =
    finishedStock !== null && finishedStock !== undefined
      ? round3(
          toFiniteNumber(finishedStock) +
            toFiniteNumber(editingSameProductQty),
        )
      : null;

  return {
    gross,
    total,
    netUnit,
    availableFinished,
  };
}
