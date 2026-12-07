import { describe, expect, it } from 'vitest';
import type {
  CashflowItem,
  DashboardSummaryDto,
  ProductionDto,
} from '@/types/contracts';
import {
  computeGoalAttainment,
  computeOverdueSummary,
  formatDashboardSubtitles,
} from './dashboard-math';

function makeProduction(overrides: Partial<ProductionDto> = {}): ProductionDto {
  return {
    id: 'prod-1',
    date: '2026-12-01',
    line: 'Linha 1',
    productId: null,
    productName: 'Bobina 30cm',
    unit: 'kg',
    area: 'Extrusão',
    quantity: 100,
    goal: 100,
    goalAttainmentPct: 100,
    notes: null,
    createdById: null,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

function makeSummary(
  overrides: Partial<DashboardSummaryDto> = {},
): DashboardSummaryDto {
  return {
    period: { from: null, to: null },
    revenue: 10000,
    materialPurchasesSpend: 4000,
    materialConsumptionCost: 2000,
    materialLossCost: 300,
    recyclableLossCost: 100,
    definitiveLossCost: 200,
    operationalExpenses: 1700,
    investments: 1500,
    factorySpend: 4000,
    operationalResult: 6000,
    profitMarginPct: 60,
    partnerCreditsPeriod: 2500,
    netCashWithPartnerAndInvestments: 7000,
    receivablesTotal: 1200,
    payablesTotal: 800,
    inventoryCostValue: 5000,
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
    ...overrides,
  };
}

describe('dashboard-math', () => {
  it('aggregates goalAttainment by "product (unit)" and ignores productions without positive goal', () => {
    const productions: ProductionDto[] = [
      makeProduction({
        id: '1',
        productName: 'Bobina 30cm',
        unit: 'kg',
        quantity: 60,
        goal: 100,
      }),
      makeProduction({
        id: '2',
        productName: 'Bobina 30cm',
        unit: 'kg',
        quantity: 90,
        goal: 100,
      }),
      makeProduction({
        id: '3',
        productName: 'Saco 50L',
        unit: 'un',
        quantity: 120,
        goal: 100,
      }),
      makeProduction({
        id: '4',
        productName: 'Sem Meta',
        unit: 'kg',
        quantity: 50,
        goal: null,
      }),
      makeProduction({
        id: '5',
        productName: 'Meta Zero',
        unit: 'kg',
        quantity: 50,
        goal: 0,
      }),
    ];

    const result = computeGoalAttainment(productions);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      label: 'Saco 50L (un)',
      value: 120,
      displayValue: '120%',
    });
    expect(result[1]).toEqual({
      label: 'Bobina 30cm (kg)',
      value: 75,
      displayValue: '75%',
    });
  });

  it('computes overdue payables and receivables counts and totals from cashflow items', () => {
    const items: CashflowItem[] = [
      {
        flow: 'PAYABLE',
        sourceType: 'MATERIAL_ENTRY',
        sourceId: 'e1',
        date: '2026-11-01',
        dueDate: '2026-11-10',
        dueStatus: 'OVERDUE',
        description: 'Compra PP',
        amount: 450.5,
      },
      {
        flow: 'PAYABLE',
        sourceType: 'EXPENSE',
        sourceId: 'x1',
        date: '2026-11-02',
        dueDate: '2026-11-15',
        dueStatus: 'OVERDUE',
        description: 'Energia',
        amount: 300,
      },
      {
        flow: 'PAYABLE',
        sourceType: 'EXPENSE',
        sourceId: 'x2',
        date: '2026-12-01',
        dueDate: '2026-12-20',
        dueStatus: 'ON_TIME',
        description: 'Aluguel',
        amount: 1000,
      },
      {
        flow: 'RECEIVABLE',
        sourceType: 'SALE',
        sourceId: 's1',
        date: '2026-11-01',
        dueDate: '2026-11-20',
        dueStatus: 'OVERDUE',
        description: 'Venda Cliente A',
        amount: 820.25,
      },
    ];

    const summary = computeOverdueSummary(items);

    expect(summary).toEqual({
      hasOverdue: true,
      overduePayablesCount: 2,
      overduePayablesTotal: 750.5,
      overdueReceivablesCount: 1,
      overdueReceivablesTotal: 820.25,
    });
  });

  it('formats dashboard subtitles with margin %, loss % over consumption, investments, and counts', () => {
    const subtitles = formatDashboardSubtitles(makeSummary(), {
      salesCount: 3,
      partnerCreditsCount: 1,
    });

    expect(subtitles.revenueSub).toBe('3 vendas');
    expect(subtitles.factorySpendSub).toBe('+ R$ 1.500,00 em investimentos');
    expect(subtitles.operationalResultSub).toBe('Margem de 60% sobre vendas');
    expect(subtitles.partnerCreditsSub).toBe(
      '1 aporte · Caixa c/ sócio e invest.: R$ 7.000,00',
    );
    expect(subtitles.lossSub).toBe('15% do consumo · Definitiva: R$ 200,00');
  });

  it('formats empty-period fallback subtitles when revenue, consumption, and investments are zero', () => {
    const subtitles = formatDashboardSubtitles(
      makeSummary({
        revenue: 0,
        materialConsumptionCost: 0,
        investments: 0,
        operationalResult: 0,
        netCashWithPartnerAndInvestments: 0,
      }),
      { salesCount: 1, partnerCreditsCount: 2 },
    );

    expect(subtitles.revenueSub).toBe('1 venda');
    expect(subtitles.factorySpendSub).toBe(
      'Operação sem investimentos no período',
    );
    expect(subtitles.operationalResultSub).toBe('Sem vendas no período');
    expect(subtitles.partnerCreditsSub).toBe(
      '2 aportes · Caixa c/ sócio e invest.: R$ 0,00',
    );
    expect(subtitles.lossSub).toBe('Sem consumo registrado no período');
  });
});
