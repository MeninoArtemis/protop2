'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PeriodRange } from '@/features/shell/period-context';
import {
  CASHFLOW_BADGES_QUERY_KEY,
  MATERIALS_QUERY_KEY,
} from '@/features/shell/use-shell-badges';
import { apiFetch } from '@/lib/api-client';
import type {
  CreateMaterialConsumptionRequest,
  CreateMaterialEntryRequest,
  CreateMaterialLossRequest,
  CreateMaterialRequest,
  DeleteResponse,
  LookupsResponse,
  MaterialConsumptionItem,
  MaterialEntryItem,
  MaterialItem,
  MaterialLossesResponse,
  MaterialLossItem,
  UpdateMaterialConsumptionRequest,
  UpdateMaterialEntryRequest,
  UpdateMaterialLossRequest,
  UpdateMaterialRequest,
} from '@/types/contracts';

export const MATERIAL_ENTRIES_QUERY_KEY = ['material-entries'] as const;
export const MATERIAL_CONSUMPTIONS_QUERY_KEY = ['material-consumptions'] as const;
export const MATERIAL_LOSSES_QUERY_KEY = ['material-losses'] as const;
export const LOOKUPS_QUERY_KEY = ['lookups'] as const;

function buildPeriodQueryString(period?: PeriodRange): string {
  const params = new URLSearchParams();
  if (period?.from) {
    params.set('from', period.from);
  }
  if (period?.to) {
    params.set('to', period.to);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function useMaterials() {
  return useQuery({
    queryKey: MATERIALS_QUERY_KEY,
    queryFn: () => apiFetch<MaterialItem[]>('materials'),
  });
}

export function useMaterialEntries(period?: PeriodRange) {
  return useQuery({
    queryKey: [...MATERIAL_ENTRIES_QUERY_KEY, period?.from ?? '', period?.to ?? ''],
    queryFn: () =>
      apiFetch<MaterialEntryItem[]>(`material-entries${buildPeriodQueryString(period)}`),
  });
}

export function useMaterialConsumptions(period?: PeriodRange) {
  return useQuery({
    queryKey: [
      ...MATERIAL_CONSUMPTIONS_QUERY_KEY,
      period?.from ?? '',
      period?.to ?? '',
    ],
    queryFn: () =>
      apiFetch<MaterialConsumptionItem[]>(
        `material-consumptions${buildPeriodQueryString(period)}`,
      ),
  });
}

export function useMaterialLosses(period?: PeriodRange) {
  return useQuery({
    queryKey: [...MATERIAL_LOSSES_QUERY_KEY, period?.from ?? '', period?.to ?? ''],
    queryFn: () =>
      apiFetch<MaterialLossesResponse>(
        `material-losses${buildPeriodQueryString(period)}`,
      ),
  });
}

export function useLookups() {
  return useQuery({
    queryKey: LOOKUPS_QUERY_KEY,
    queryFn: () => apiFetch<LookupsResponse>('lookups'),
  });
}

export function useMaterialMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: MATERIALS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: MATERIAL_ENTRIES_QUERY_KEY }),
      queryClient.invalidateQueries({
        queryKey: MATERIAL_CONSUMPTIONS_QUERY_KEY,
      }),
      queryClient.invalidateQueries({ queryKey: MATERIAL_LOSSES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['payables'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateMaterialRequest) =>
      apiFetch<MaterialItem>('materials', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMaterialRequest }) =>
      apiFetch<MaterialItem>(`materials/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`materials/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function useMaterialEntryMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: MATERIALS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: MATERIAL_ENTRIES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['payables'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateMaterialEntryRequest) =>
      apiFetch<MaterialEntryItem>('material-entries', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMaterialEntryRequest }) =>
      apiFetch<MaterialEntryItem>(`material-entries/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const togglePaid = useMutation({
    mutationFn: (id: string) =>
      apiFetch<MaterialEntryItem>(`material-entries/${id}/toggle-paid`, {
        method: 'PATCH',
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`material-entries/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, togglePaid, remove };
}

export function useMaterialConsumptionMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: MATERIALS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: MATERIAL_CONSUMPTIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: CASHFLOW_BADGES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: LOOKUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateMaterialConsumptionRequest) =>
      apiFetch<MaterialConsumptionItem>('material-consumptions', {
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
      data: UpdateMaterialConsumptionRequest;
    }) =>
      apiFetch<MaterialConsumptionItem>(`material-consumptions/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`material-consumptions/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function useMaterialLossMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: MATERIALS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: MATERIAL_LOSSES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: CASHFLOW_BADGES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: LOOKUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateMaterialLossRequest) =>
      apiFetch<MaterialLossItem>('material-losses', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMaterialLossRequest }) =>
      apiFetch<MaterialLossItem>(`material-losses/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`material-losses/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}
