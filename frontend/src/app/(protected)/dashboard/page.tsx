'use client';

import Link from 'next/link';
import { Button } from '@/components/atoms/Button';
import { Icon } from '@/components/atoms/Icon';
import { AlertCard } from '@/components/molecules/AlertCard';
import { KpiCard } from '@/components/molecules/KpiCard';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { RankingCard } from '@/components/organisms/RankingCard';
import { useDashboardData } from '@/features/dashboard/use-dashboard-data';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatNumber } from '@/lib/formatters';

export default function DashboardPage() {
  const { period, setPeriod } = usePeriod();
  const {
    summary,
    goalAttainment,
    overdueSummary,
    productionFormatter,
    subtitles,
    isLoading,
    error,
  } = useDashboardData(period);

  const errorMessage = error ? translateApiError(error) : null;

  return (
    <>
      <PeriodBar
        period={period}
        onChange={setPeriod}
        rightSlot={
          <Button
            variant="secondary"
            className="bar-end"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.print();
              }
            }}
          >
            <Icon name="print" /> Imprimir / Salvar PDF
          </Button>
        }
      />

      {errorMessage ? (
        <div className="alert-card alert-danger" role="alert">
          <div className="alert-head" style={{ marginBottom: 0 }}>
            <span>{errorMessage}</span>
          </div>
        </div>
      ) : null}

      {isLoading && !summary ? (
        <div className="card">
          <div className="empty">Carregando indicadores do painel...</div>
        </div>
      ) : null}

      {summary ? (
        <>
          <div className="kpi-grid">
            <KpiCard
              title="Faturamento (período)"
              highlight
              tone="pos"
              value={formatCurrency(summary.revenue)}
              subtitle={subtitles?.revenueSub}
              href="/sales"
            />
            <KpiCard
              title="Gasto da fábrica (período)"
              highlight
              tone="neg"
              value={formatCurrency(summary.factorySpend)}
              subtitle={subtitles?.factorySpendSub}
              href="/expenses"
            />
            <KpiCard
              title="Resultado operacional"
              tone={summary.operationalResult >= 0 ? 'pos' : 'neg'}
              value={formatCurrency(summary.operationalResult)}
              subtitle={subtitles?.operationalResultSub}
              href="/cashflow"
            />
            <KpiCard
              title="Crédito de sócio (período)"
              tone="pos"
              value={formatCurrency(summary.partnerCreditsPeriod)}
              subtitle={subtitles?.partnerCreditsSub}
              href="/partner-credits"
            />
            <KpiCard
              title="Contas a receber"
              tone={summary.receivablesTotal > 0 ? 'warn' : 'default'}
              value={formatCurrency(summary.receivablesTotal)}
              href="/cashflow?flow=RECEIVABLE"
            />
            <KpiCard
              title="Consumo de material"
              value={formatCurrency(summary.materialConsumptionCost)}
              href="/material-consumptions"
            />
            <KpiCard
              title="Aparas e perdas de material"
              tone="neg"
              value={formatCurrency(summary.materialLossCost)}
              subtitle={subtitles?.lossSub}
              href="/material-losses"
            />
            <KpiCard
              title="Gastos operacionais"
              value={formatCurrency(summary.operationalExpenses)}
              href="/expenses?kind=OPERATIONAL"
            />
            <KpiCard
              title="Investimentos"
              tone="warn"
              value={formatCurrency(summary.investments)}
              href="/expenses?kind=INVESTMENT"
            />
            <KpiCard
              title="Compras de material"
              value={formatCurrency(summary.materialPurchasesSpend)}
              href="/material-entries"
            />
            <KpiCard
              title="Saldo em estoque (custo)"
              value={formatCurrency(summary.inventoryCostValue)}
              href="/materials"
            />
            <KpiCard
              title="Contas a pagar"
              value={formatCurrency(summary.payablesTotal)}
              href="/cashflow?flow=PAYABLE"
            />
          </div>

          {summary.lowStockAlerts.length > 0 ? (
            <AlertCard
              variant="warn"
              title="Material abaixo do mínimo"
              tags={summary.lowStockAlerts.map((item) => (
                <span key={item.materialId}>
                  <strong>{item.name}</strong> {formatNumber(item.stock)}{' '}
                  {item.unit} (mín. {formatNumber(item.minStock)})
                </span>
              ))}
            />
          ) : null}

          {overdueSummary.hasOverdue ? (
            <AlertCard
              variant="danger"
              title="Há cobranças ou pagamentos vencidos"
              actions={
                <Link href="/cashflow" className="s btn-sm">
                  Abrir fluxo de caixa
                </Link>
              }
              tags={[
                ...(overdueSummary.overduePayablesCount > 0
                  ? [
                      <span key="payables">
                        <strong>A pagar:</strong>{' '}
                        {overdueSummary.overduePayablesCount} ·{' '}
                        {formatCurrency(overdueSummary.overduePayablesTotal)}
                      </span>,
                    ]
                  : []),
                ...(overdueSummary.overdueReceivablesCount > 0
                  ? [
                      <span key="receivables">
                        <strong>A receber:</strong>{' '}
                        {overdueSummary.overdueReceivablesCount} ·{' '}
                        {formatCurrency(overdueSummary.overdueReceivablesTotal)}
                      </span>,
                    ]
                  : []),
              ]}
            />
          ) : null}

          <div className="cols">
            <RankingCard
              title="Produção por linha (Linha 1 × Linha 2)"
              items={summary.charts.productionByLine}
              formatValue={productionFormatter}
            />
            <RankingCard
              title="Produção por produto"
              items={summary.charts.productionByProduct}
              formatValue={productionFormatter}
            />
            <RankingCard
              title="Vendas por produto"
              items={summary.charts.salesByProduct}
            />
            <RankingCard
              title="Vendas por cliente"
              items={summary.charts.salesByCustomer}
            />
            <RankingCard
              title="Aparas e perdas por motivo"
              items={summary.charts.lossesByReason}
            />
            <RankingCard
              title="Consumo por setor / linha"
              items={summary.charts.consumptionByArea}
            />
            <RankingCard
              title="Produção por setor / máquina"
              items={summary.charts.productionByArea}
              formatValue={productionFormatter}
            />
            <RankingCard
              title="Atingimento de metas por produto"
              items={goalAttainment}
              formatValue={(n) => `${formatNumber(n)}%`}
              emptyMessage="Registre metas de produção para acompanhar este indicador."
            />
          </div>
        </>
      ) : null}
    </>
  );
}
