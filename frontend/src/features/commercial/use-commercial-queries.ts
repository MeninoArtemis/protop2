'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LOOKUPS_QUERY_KEY } from '@/features/inventory/use-inventory-queries';
import type { PeriodRange } from '@/features/shell/period-context';
import { apiFetch } from '@/lib/api-client';
import type {
  AreaUnitCostDto,
  CreateProductRequest,
  CreateProductionRequest,
  CreateSaleRequest,
  DeleteResponse,
  FinishedStockItemDto,
  ProductDto,
  ProductionDto,
  SaleDto,
  UpdateProductRequest,
  UpdateProductionRequest,
  UpdateSaleRequest,
} from '@/types/contracts';

export const PRODUCTS_QUERY_KEY = ['products'] as const;
export const PRODUCTIONS_QUERY_KEY = ['productions'] as const;
export const FINISHED_STOCK_QUERY_KEY = ['finished-stock'] as const;
export const UNIT_COSTS_QUERY_KEY = ['unit-costs'] as const;
export const SALES_QUERY_KEY = ['sales'] as const;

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

export function useProducts() {
  return useQuery({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: () => apiFetch<ProductDto[]>('products'),
  });
}

export function useProductions(period?: PeriodRange) {
  return useQuery({
    queryKey: [...PRODUCTIONS_QUERY_KEY, period?.from ?? '', period?.to ?? ''],
    queryFn: () =>
      apiFetch<ProductionDto[]>(`productions${buildPeriodQueryString(period)}`),
  });
}

export function useFinishedStock() {
  return useQuery({
    queryKey: FINISHED_STOCK_QUERY_KEY,
    queryFn: () => apiFetch<FinishedStockItemDto[]>('productions/finished-stock'),
  });
}

export function useAreaUnitCosts(period?: PeriodRange) {
  return useQuery({
    queryKey: [...UNIT_COSTS_QUERY_KEY, period?.from ?? '', period?.to ?? ''],
    queryFn: () =>
      apiFetch<AreaUnitCostDto[]>(
        `productions/unit-costs${buildPeriodQueryString(period)}`,
      ),
  });
}

export function useSales(period?: PeriodRange) {
  return useQuery({
    queryKey: [...SALES_QUERY_KEY, period?.from ?? '', period?.to ?? ''],
    queryFn: () => apiFetch<SaleDto[]>(`sales${buildPeriodQueryString(period)}`),
  });
}

export function useProductMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: PRODUCTIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: FINISHED_STOCK_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: SALES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: UNIT_COSTS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['payables'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateProductRequest) =>
      apiFetch<ProductDto>('products', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductRequest }) =>
      apiFetch<ProductDto>(`products/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`products/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function useProductionMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: PRODUCTIONS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: FINISHED_STOCK_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: UNIT_COSTS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: LOOKUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateProductionRequest) =>
      apiFetch<ProductionDto>('productions', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductionRequest }) =>
      apiFetch<ProductionDto>(`productions/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`productions/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

export function useSaleMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: SALES_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: FINISHED_STOCK_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['payables'] }),
      queryClient.invalidateQueries({ queryKey: LOOKUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ['dashboard'] }),
    ]);
  };

  const create = useMutation({
    mutationFn: (payload: CreateSaleRequest) =>
      apiFetch<SaleDto>('sales', {
        method: 'POST',
        body: payload,
      }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateSaleRequest }) =>
      apiFetch<SaleDto>(`sales/${id}`, {
        method: 'PATCH',
        body: data,
      }),
    onSuccess: invalidate,
  });

  const togglePaid = useMutation({
    mutationFn: (id: string) =>
      apiFetch<SaleDto>(`sales/${id}/toggle-paid`, {
        method: 'PATCH',
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch<DeleteResponse>(`sales/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: invalidate,
  });

  return { create, update, togglePaid, remove };
}
