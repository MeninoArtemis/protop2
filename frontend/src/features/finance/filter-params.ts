import type { ExpenseKind } from '@/types/contracts';

export type ExpenseKindFilter = 'ALL' | ExpenseKind;
export type FlowFilter = 'ALL' | 'PAYABLE' | 'RECEIVABLE';

export function parseExpenseKindFilter(
  value: string | null | undefined,
): ExpenseKindFilter {
  if (value === 'OPERATIONAL' || value === 'INVESTMENT') {
    return value;
  }
  return 'ALL';
}

export function parseCashflowFilter(
  value: string | null | undefined,
): FlowFilter {
  if (value === 'PAYABLE' || value === 'RECEIVABLE') {
    return value;
  }
  return 'ALL';
}
