'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { AlertCard } from '@/components/molecules/AlertCard';
import { KpiCard } from '@/components/molecules/KpiCard';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import {
  parseCashflowFilter,
  type FlowFilter,
} from '@/features/finance/filter-params';
import {
  useCashflow,
  useToggleCashflowPaid,
} from '@/features/finance/use-finance-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import {
  formatCurrency,
  formatDate,
  type DueStatusInfo,
} from '@/lib/formatters';
import type { CashflowItem, DueStatus } from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: 'due:1', label: 'Vencimento (mais próximo)' },
  { value: 'due:-1', label: 'Vencimento (mais distante)' },
  { value: 'status:1', label: 'Situação (vencidas primeiro)' },
  { value: 'amount:-1', label: 'Valor (maior)' },
  { value: 'description:1', label: 'Descrição (A–Z)' },
];

function mapDueStatus(status: DueStatus): DueStatusInfo {
  switch (status) {
    case 'OVERDUE':
      return { label: 'Vencida', cls: 'neg', rank: 0 };
    case 'DUE_TODAY':
      return { label: 'Vence hoje', cls: 'warn', rank: 1 };
    case 'ON_TIME':
      return { label: 'Em dia', cls: 'pos', rank: 2 };
    case 'NO_DUE_DATE':
    default:
      return { label: 'Sem data', cls: 'muted', rank: 3 };
  }
}

function CashflowPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlFlowFilter = parseCashflowFilter(searchParams.get('flow'));

  const { period, setPeriod, resetPeriod } = usePeriod();
  const cashflowQuery = useCashflow(period);
  const togglePaid = useToggleCashflowPaid();

  const [flowFilter, setFlowFilter] = useState<FlowFilter>(urlFlowFilter);
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setFlowFilter(urlFlowFilter);
  }, [urlFlowFilter]);

  const handleFlowFilterChange = (next: FlowFilter) => {
    setFlowFilter(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'ALL') {
      params.delete('flow');
    } else {
      params.set('flow', next);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const items = useMemo(
    () => cashflowQuery.data?.items ?? [],
    [cashflowQuery.data?.items],
  );
  const totalPayable = cashflowQuery.data?.totalPayable ?? 0;
  const totalReceivable = cashflowQuery.data?.totalReceivable ?? 0;
  const projectedNet = cashflowQuery.data?.projectedNet ?? 0;

  const overdueCount = useMemo(
    () => items.filter((item) => item.dueStatus === 'OVERDUE').length,
    [items],
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (flowFilter !== 'ALL' && item.flow !== flowFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const statusInfo = mapDueStatus(item.dueStatus);
      const searchable = [
        item.description,
        item.flow === 'RECEIVABLE'
          ? 'a receber cliente venda entrada'
          : 'a pagar fornecedor despesa saida',
        statusInfo.label,
        item.dueDate ?? '',
        formatDate(item.dueDate || item.date),
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [items, flowFilter, search]);

  const handleTogglePaid = async (item: CashflowItem) => {
    setActionError(null);
    try {
      await togglePaid.mutateAsync({
        sourceType: item.sourceType,
        sourceId: item.sourceId,
      });
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const columns = useMemo<DataTableColumn<CashflowItem>[]>(
    () => [
      {
        key: 'due',
        label: 'Vencimento',
        sortAccessor: (row) => row.dueDate || row.date || '9999-99-99',
        render: (row) => formatDate(row.dueDate || row.date),
      },
      {
        key: 'status',
        label: 'Situação',
        sortAccessor: (row) => mapDueStatus(row.dueStatus).rank,
        render: (row) => {
          const info = mapDueStatus(row.dueStatus);
          return <Badge variant={info.cls}>{info.label}</Badge>;
        },
      },
      {
        key: 'description',
        label: 'Descrição',
        isCardTitle: true,
        sortAccessor: (row) => row.description,
        render: (row) => row.description,
      },
      {
        key: 'flow',
        label: 'Tipo',
        render: (row) => (
          <Badge variant={row.flow === 'RECEIVABLE' ? 'pos' : 'neg'}>
            {row.flow === 'RECEIVABLE' ? 'Entrada' : 'Saída'}
          </Badge>
        ),
      },
      {
        key: 'amount',
        label: 'Valor',
        alignRight: true,
        sortAccessor: (row) => Number(row.amount) || 0,
        render: (row) => (
          <b className={row.flow === 'RECEIVABLE' ? 'pos' : 'neg'}>
            {formatCurrency(row.amount)}
          </b>
        ),
      },
      {
        key: 'actions',
        label: '',
        isAction: true,
        render: (row) => (
          <Button
            variant="secondary"
            disabled={togglePaid.isPending}
            onClick={() => void handleTogglePaid(row)}
          >
            {row.flow === 'RECEIVABLE' ? 'Marcar recebido' : 'Marcar pago'}
          </Button>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [togglePaid.isPending],
  );

  const queryError = cashflowQuery.isError
    ? translateApiError(cashflowQuery.error)
    : null;

  const hasFilters = Boolean(
    search.trim() || flowFilter !== 'ALL' || period.from || period.to,
  );

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <div className="kpi-grid cash-kpis">
        <KpiCard
          title="Saídas previstas"
          tone="neg"
          value={formatCurrency(totalPayable)}
          subtitle="Contas ainda não pagas"
        />
        <KpiCard
          title="Entradas previstas"
          tone="pos"
          value={formatCurrency(totalReceivable)}
          subtitle="Vendas ainda não recebidas"
        />
        <KpiCard
          title="Saldo previsto"
          tone={projectedNet >= 0 ? 'pos' : 'neg'}
          value={formatCurrency(projectedNet)}
          subtitle="Entradas menos saídas em aberto"
        />
      </div>

      {overdueCount > 0 ? (
        <AlertCard
          variant="warn"
          title={`${overdueCount} ${overdueCount === 1 ? 'lançamento vencido' : 'lançamentos vencidos'}`}
        />
      ) : null}

      {actionError || queryError ? (
        <div className="alert-card alert-danger" role="alert">
          <div className="alert-head" style={{ marginBottom: 0 }}>
            <span>{actionError ?? queryError}</span>
          </div>
        </div>
      ) : null}

      <div
        className="bar flow-filters"
        role="group"
        aria-label="Filtrar fluxo de caixa"
      >
        <Button
          variant={flowFilter === 'ALL' ? 'primary' : 'secondary'}
          aria-pressed={flowFilter === 'ALL'}
          onClick={() => handleFlowFilterChange('ALL')}
        >
          Tudo
        </Button>
        <Button
          variant={flowFilter === 'PAYABLE' ? 'primary' : 'secondary'}
          aria-pressed={flowFilter === 'PAYABLE'}
          onClick={() => handleFlowFilterChange('PAYABLE')}
        >
          A pagar
        </Button>
        <Button
          variant={flowFilter === 'RECEIVABLE' ? 'primary' : 'secondary'}
          aria-pressed={flowFilter === 'RECEIVABLE'}
          onClick={() => handleFlowFilterChange('RECEIVABLE')}
        >
          A receber
        </Button>
      </div>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Buscar cliente, fornecedor ou descrição..."
      />

      <DataTable
        rows={filteredItems}
        columns={columns}
        rowKey={(row) => `${row.sourceType}:${row.sourceId}`}
        initialSort={{ key: 'due', dir: 1 }}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          cashflowQuery.isLoading
            ? 'Carregando fluxo de caixa...'
            : 'Nenhum lançamento em aberto para este filtro.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          handleFlowFilterChange('ALL');
          resetPeriod();
        }}
        footer={
          filteredItems.length > 0 ? (
            <tr>
              <td colSpan={4} className="tfoot-title">
                Saldo líquido previsto
              </td>
              <td data-label="Saldo líquido" className="r">
                <b className={projectedNet >= 0 ? 'pos' : 'neg'}>
                  {formatCurrency(projectedNet)}
                </b>
              </td>
              <td className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />
    </>
  );
}

export default function CashflowPage() {
  return (
    <Suspense fallback={null}>
      <CashflowPageContent />
    </Suspense>
  );
}
