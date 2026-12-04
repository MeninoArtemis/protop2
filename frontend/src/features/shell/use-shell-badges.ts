'use client';

import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-client';
import type { CashflowResponse, MaterialItem } from '@/types/contracts';

export interface ShellBadgeCounts {
  materials: number;
  sales: number;
  cashflow: number;
}

export function useShellBadges(enabled = true): ShellBadgeCounts {
  const materialsQuery = useQuery({
    queryKey: ['materials'],
    queryFn: () => apiFetch<MaterialItem[]>('materials'),
    enabled,
  });

  const cashflowQuery = useQuery({
    queryKey: ['payables', 'cashflow', 'all'],
    queryFn: () => apiFetch<CashflowResponse>('payables/cashflow'),
    enabled,
  });

  const materials = (materialsQuery.data ?? []).filter(
    (item) => item.isLowStock === true,
  ).length;

  const cashflowItems = cashflowQuery.data?.items ?? [];
  const sales = cashflowItems.filter((item) => item.flow === 'RECEIVABLE').length;
  const cashflow = cashflowItems.filter((item) => item.flow === 'PAYABLE').length;

  return { materials, sales, cashflow };
}
