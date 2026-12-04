'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  useProductions,
  useSales,
} from '@/features/commercial/use-commercial-queries';
import {
  DASHBOARD_QUERY_KEY,
  useCashflow,
  usePartnerCredits,
} from '@/features/finance/use-finance-queries';
import type { PeriodRange } from '@/features/shell/period-context';
import { apiFetch } from '@/lib/api-client';
import type { DashboardSummaryDto } from '@/types/contracts';
import {
  computeGoalAttainment,
  computeOverdueSummary,
  formatDashboardSubtitles,
  getProductionFormatter,
} from './dashboard-math';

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

export function useDashboardSummary(period?: PeriodRange) {
  return useQuery({
    queryKey: [...DASHBOARD_QUERY_KEY, 'summary', period?.from ?? '', period?.to ?? ''],
    queryFn: () =>
      apiFetch<DashboardSummaryDto>(
        `dashboard/summary${buildPeriodQueryString(period)}`,
      ),
  });
}

export function useDashboardData(period: PeriodRange) {
  const summaryQuery = useDashboardSummary(period);
  const productionsQuery = useProductions(period);
  const salesQuery = useSales(period);
  const partnerCreditsQuery = usePartnerCredits(period);
  const cashflowAllQuery = useCashflow();

  const summary = summaryQuery.data;
  const productions = useMemo(
    () => productionsQuery.data ?? [],
    [productionsQuery.data],
  );
  const cashflowItems = useMemo(
    () => cashflowAllQuery.data?.items ?? [],
    [cashflowAllQuery.data?.items],
  );

  const goalAttainment = useMemo(
    () => computeGoalAttainment(productions),
    [productions],
  );

  const overdueSummary = useMemo(
    () => computeOverdueSummary(cashflowItems),
    [cashflowItems],
  );

  const productionFormatter = useMemo(
    () => getProductionFormatter(productions),
    [productions],
  );

  const subtitles = useMemo(() => {
    if (!summary) {
      return null;
    }
    return formatDashboardSubtitles(summary, {
      salesCount: salesQuery.data?.length ?? 0,
      partnerCreditsCount: partnerCreditsQuery.data?.items.length ?? 0,
    });
  }, [summary, salesQuery.data?.length, partnerCreditsQuery.data?.items.length]);

  const isLoading =
    summaryQuery.isLoading ||
    productionsQuery.isLoading ||
    cashflowAllQuery.isLoading;

  const error =
    summaryQuery.error ??
    productionsQuery.error ??
    cashflowAllQuery.error ??
    null;

  return {
    summary,
    goalAttainment,
    overdueSummary,
    productionFormatter,
    subtitles,
    isLoading,
    error,
  };
}
