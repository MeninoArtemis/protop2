import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DashboardSummaryDto } from '@/types/contracts';
import DashboardPage from './page';

vi.mock('@/features/shell/period-context', () => ({
  usePeriod: () => ({
    period: { from: '', to: '' },
    setPeriod: vi.fn(),
    resetPeriod: vi.fn(),
  }),
}));

const SAMPLE_SUMMARY: DashboardSummaryDto = {
  period: { from: null, to: null },
  revenue: 23348,
  factorySpend: 47023.74,
  operationalResult: -23675.74,
  profitMarginPct: -101.4,
  partnerCreditsPeriod: 50780,
  netCashWithPartnerAndInvestments: -167465.74,
  receivablesTotal: 0,
  materialConsumptionCost: 0,
  materialLossCost: 0,
  recyclableLossCost: 0,
  definitiveLossCost: 0,
  operationalExpenses: 47023.74,
  investments: 194570,
  materialPurchasesSpend: 98610,
  inventoryCostValue: 98610,
  payablesTotal: 189769.99,
  lowStockAlerts: [],
  charts: {
    productionByLine: [],
    productionByProduct: [],
    salesByProduct: [],
    salesByCustomer: [],
    lossesByReason: [],
    consumptionByArea: [],
    productionByArea: [],
  },
};

vi.mock('@/features/dashboard/use-dashboard-data', () => ({
  useDashboardData: () => ({
    summary: SAMPLE_SUMMARY,
    goalAttainment: [],
    overdueSummary: {
      hasOverdue: false,
      overduePayablesCount: 0,
      overduePayablesTotal: 0,
      overdueReceivablesCount: 0,
      overdueReceivablesTotal: 0,
    },
    productionFormatter: (n: number) => String(n),
    subtitles: {
      revenueSub: '4 vendas',
      factorySpendSub: '+ R$ 194.570,00 em investimentos',
      operationalResultSub: 'Margem de -101,4% sobre vendas',
      partnerCreditsSub: '2 aportes',
      lossSub: 'Sem consumo registrado no período',
    },
    isLoading: false,
    error: null,
  }),
}));

describe('DashboardPage KPI navigation', () => {
  it('renders all 12 KPI cards as links pointing to their mapped routes', () => {
    render(<DashboardPage />);

    const expectedRoutes: Array<[string, string]> = [
      ['Faturamento (período)', '/sales'],
      ['Gasto da fábrica (período)', '/expenses'],
      ['Resultado operacional', '/cashflow'],
      ['Crédito de sócio (período)', '/partner-credits'],
      ['Contas a receber', '/cashflow?flow=RECEIVABLE'],
      ['Consumo de material', '/material-consumptions'],
      ['Aparas e perdas de material', '/material-losses'],
      ['Gastos operacionais', '/expenses?kind=OPERATIONAL'],
      ['Investimentos', '/expenses?kind=INVESTMENT'],
      ['Compras de material', '/material-entries'],
      ['Saldo em estoque (custo)', '/materials'],
      ['Contas a pagar', '/cashflow?flow=PAYABLE'],
    ];

    for (const [title, href] of expectedRoutes) {
      const link = screen.getByRole('link', {
        name: new RegExp(title.replace(/[()]/g, '\\$&')),
      });
      expect(link).toHaveAttribute('href', href);
    }
  });
});
