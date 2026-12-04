'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LOOKUPS_QUERY_KEY,
  MATERIAL_ENTRIES_QUERY_KEY,
} from '@/features/inventory/use-inventory-queries';
import { SALES_QUERY_KEY } from '@/features/commercial/use-commercial-queries';
import type { PeriodRange } from '@/features/shell/period-context';
import { apiFetch } from '@/lib/api-client';
import type {
  CashflowResponse,
  CreateExpenseRequest,
  CreatePartnerCreditRequest,
  DeleteResponse,
  ExpenseDto,
  ExpenseKind,
  PartnerCreditDto,
  PartnerCreditsResponseDto,
  PayableSourceType,
  UpdateExpenseRequest,
  UpdatePartnerCreditRequest,
} from '@/types/contracts';

export const EXPENSES_QUERY_KEY = ['expenses'] as const;
export const PARTNER_CREDITS_QUERY_KEY = ['partner-credits'] as const;
export const PAYABLES_QUERY_KEY = ['payables'] as const;
export const DASHBOARD_QUERY_KEY = ['dashboard'] as const;

function buildQueryString(paramsMap: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(paramsMap)) {
    if (value) {
      params.set(key, value);
    }
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function useExpenses(period?: PeriodRange, kind?: ExpenseKind) {
  return useQuery({
    queryKey: [
      ...EXPENSES_QUERY_KEY,
      period?.from ?? '',
      period?.to ?? '',
      kind ?? '',
    ],
    queryFn: () =>
      apiFetch<ExpenseDto[]>(
        `expenses${buildQueryString({
          from: period?.from,
          to: period?.to,
          kind,
        })}`,
      ),
  });
}

export function useExpenseMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: EXPENSES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: PAYABLES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: LOOKUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateExpenseRequest) =>
      apiFetch<ExpenseDto>('expenses', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateExpenseRequest }) =>
      apiFetch<ExpenseDto>(`expenses/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const togglePaid = useMutation({
    mutationFn: (id: string) =>
      apiFetch<ExpenseDto>(`expenses/${id}/toggle-paid`, {
        method: 'PATCH',
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`expenses/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, togglePaid, remove };
}

export function usePartnerCredits(period?: PeriodRange) {
  return useQuery({
    queryKey: [
      ...PARTNER_CREDITS_QUERY_KEY,
      period?.from ?? '',
      period?.to ?? '',
    ],
    queryFn: () =>
      apiFetch<PartnerCreditsResponseDto>(
        `partner-credits${buildQueryString({
          from: period?.from,
          to: period?.to,
        })}`,
      ),
  });
}

export function usePartnerCreditMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: PARTNER_CREDITS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: LOOKUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreatePartnerCreditRequest) =>
      apiFetch<PartnerCreditDto>('partner-credits', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: UpdatePartnerCreditRequest;
    }) =>
      apiFetch<PartnerCreditDto>(`partner-credits/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`partner-credits/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function useCashflow(period?: PeriodRange) {
  return useQuery({
    queryKey: [
      ...PAYABLES_QUERY_KEY,
      'cashflow',
      period?.from ?? '',
      period?.to ?? '',
    ],
    queryFn: () =>
      apiFetch<CashflowResponse>(
        `payables/cashflow${buildQueryString({
          from: period?.from,
          to: period?.to,
        })}`,
      ),
  });
}

function getTogglePaidEndpoint(
  sourceType: PayableSourceType,
  sourceId: string,
): string {
  switch (sourceType) {
    case 'MATERIAL_ENTRY':
      return `material-entries/${sourceId}/toggle-paid`;
    case 'EXPENSE':
      return `expenses/${sourceId}/toggle-paid`;
    case 'SALE':
      return `sales/${sourceId}/toggle-paid`;
  }
}

export function useToggleCashflowPaid() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      sourceType,
      sourceId,
    }: {
      sourceType: PayableSourceType;
      sourceId: string;
    }) =>
      apiFetch<unknown>(getTogglePaidEndpoint(sourceType, sourceId), {
        method: 'PATCH',
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: PAYABLES_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: EXPENSES_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: MATERIAL_ENTRIES_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: SALES_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_KEY }),
      ]);
    },
  });
}
