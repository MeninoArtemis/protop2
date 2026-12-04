import type { RankingItem } from '@/components/organisms/RankingCard';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import type {
  CashflowItem,
  DashboardSummaryDto,
  ProductionDto,
} from '@/types/contracts';

export interface OverdueSummary {
  hasOverdue: boolean;
  overduePayablesCount: number;
  overduePayablesTotal: number;
  overdueReceivablesCount: number;
  overdueReceivablesTotal: number;
}

export interface DashboardSubtitles {
  revenueSub: string;
  factorySpendSub: string;
  operationalResultSub: string;
  partnerCreditsSub: string;
  lossSub: string;
}

export function computeGoalAttainment(
  productions: readonly ProductionDto[],
): RankingItem[] {
  const goalProgress = new Map<string, { qty: number; goal: number }>();

  for (const production of productions) {
    const goal = Number(production.goal) || 0;
    if (goal <= 0) {
      continue;
    }
    const unit = production.unit?.trim() || 'un';
    const key = `${production.productName} (${unit})`;
    const current = goalProgress.get(key) ?? { qty: 0, goal: 0 };
    current.qty += Number(production.quantity) || 0;
    current.goal += goal;
    goalProgress.set(key, current);
  }

  return [...goalProgress.entries()]
    .map(([label, values]) => {
      const percent = values.goal > 0 ? (values.qty / values.goal) * 100 : 0;
      return {
        label,
        value: percent,
        displayValue: `${formatNumber(percent)}%`,
      };
    })
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export function computeOverdueSummary(
  cashflowItems: readonly CashflowItem[],
): OverdueSummary {
  let overduePayablesCount = 0;
  let overduePayablesTotal = 0;
  let overdueReceivablesCount = 0;
  let overdueReceivablesTotal = 0;

  for (const item of cashflowItems) {
    if (item.dueStatus !== 'OVERDUE') {
      continue;
    }
    const amount = Number(item.amount) || 0;
    if (item.flow === 'PAYABLE') {
      overduePayablesCount += 1;
      overduePayablesTotal += amount;
    } else {
      overdueReceivablesCount += 1;
      overdueReceivablesTotal += amount;
    }
  }

  return {
    hasOverdue: overduePayablesCount > 0 || overdueReceivablesCount > 0,
    overduePayablesCount,
    overduePayablesTotal: Math.round(overduePayablesTotal * 100) / 100,
    overdueReceivablesCount,
    overdueReceivablesTotal: Math.round(overdueReceivablesTotal * 100) / 100,
  };
}

export function formatDashboardSubtitles(
  summary: DashboardSummaryDto,
  counts: { salesCount: number; partnerCreditsCount: number },
): DashboardSubtitles {
  const revenueSub = `${counts.salesCount} ${counts.salesCount === 1 ? 'venda' : 'vendas'}`;

  const factorySpendSub =
    summary.investments > 0
      ? `+ ${formatCurrency(summary.investments)} em investimentos`
      : 'Operação sem investimentos no período';

  const operationalResultSub =
    summary.revenue > 0
      ? `Margem de ${((summary.operationalResult / summary.revenue) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% sobre vendas`
      : 'Sem vendas no período';

  const partnerCreditsSub = `${counts.partnerCreditsCount} ${counts.partnerCreditsCount === 1 ? 'aporte' : 'aportes'} · Caixa c/ sócio e invest.: ${formatCurrency(summary.netCashWithPartnerAndInvestments)}`;

  const lossSub =
    summary.materialConsumptionCost > 0
      ? `${((summary.materialLossCost / summary.materialConsumptionCost) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% do consumo · Definitiva: ${formatCurrency(summary.definitiveLossCost)}`
      : 'Sem consumo registrado no período';

  return {
    revenueSub,
    factorySpendSub,
    operationalResultSub,
    partnerCreditsSub,
    lossSub,
  };
}

export function getProductionFormatter(
  productions: readonly ProductionDto[],
): (value: number) => string {
  const units = new Set(
    productions.map((item) => item.unit?.trim() || 'un').filter(Boolean),
  );
  if (units.size === 1) {
    const singleUnit = [...units][0];
    return (value: number) => `${formatNumber(value)} ${singleUnit}`;
  }
  return formatNumber;
}
