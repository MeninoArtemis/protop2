'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { KpiCard } from '@/components/molecules/KpiCard';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { ExpenseForm } from '@/components/organisms/finance/ExpenseForm';
import {
  parseExpenseKindFilter,
  type ExpenseKindFilter,
} from '@/features/finance/filter-params';
import {
  useExpenseMutations,
  useExpenses,
} from '@/features/finance/use-finance-queries';
import { useLookups } from '@/features/inventory/use-inventory-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatDate } from '@/lib/formatters';
import type {
  CreateExpenseRequest,
  ExpenseDto,
  ExpenseKind,
} from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão (mais recentes)' },
  { value: 'date:-1', label: 'Data (mais recente)' },
  { value: 'date:1', label: 'Data (mais antiga)' },
  { value: 'kind:1', label: 'Tipo (A–Z)' },
  { value: 'category:1', label: 'Categoria (A–Z)' },
  { value: 'amount:-1', label: 'Valor (maior)' },
  { value: 'paid:1', label: 'Status (A pagar primeiro)' },
];

function kindLabel(kind: ExpenseKind): string {
  return kind === 'INVESTMENT' ? 'Investimento' : 'Operacional';
}

function ExpensesPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlKindFilter = parseExpenseKindFilter(searchParams.get('kind'));

  const { period, setPeriod, resetPeriod } = usePeriod();
  const expensesQuery = useExpenses(period);
  const lookupsQuery = useLookups();
  const { create, update, remove } = useExpenseMutations();

  const [kindFilter, setKindFilter] =
    useState<ExpenseKindFilter>(urlKindFilter);
  const [search, setSearch] = useState('');
  const [editingExpense, setEditingExpense] = useState<ExpenseDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setKindFilter(urlKindFilter);
  }, [urlKindFilter]);

  const handleKindFilterChange = (next: ExpenseKindFilter) => {
    setKindFilter(next);
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'ALL') {
      params.delete('kind');
    } else {
      params.set('kind', next);
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const periodExpenses = useMemo(
    () => expensesQuery.data ?? [],
    [expensesQuery.data],
  );

  const categorySuggestions = useMemo(
    () => lookupsQuery.data?.expenseCategories ?? [],
    [lookupsQuery.data?.expenseCategories],
  );

  const stats = useMemo(() => {
    const operational = periodExpenses.filter(
      (item) => item.kind === 'OPERATIONAL',
    );
    const investments = periodExpenses.filter(
      (item) => item.kind === 'INVESTMENT',
    );
    const totalOp = operational.reduce(
      (acc, item) => acc + (Number(item.amount) || 0),
      0,
    );
    const totalInv = investments.reduce(
      (acc, item) => acc + (Number(item.amount) || 0),
      0,
    );
    return {
      operationalCount: operational.length,
      investmentCount: investments.length,
      totalOp,
      totalInv,
      totalAll: totalOp + totalInv,
    };
  }, [periodExpenses]);

  const filteredExpenses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return periodExpenses.filter((item) => {
      if (kindFilter !== 'ALL' && item.kind !== kindFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const searchable = [
        formatDate(item.date),
        kindLabel(item.kind),
        item.category,
        item.description,
        formatCurrency(item.amount),
        item.isPaid ? 'Pago' : 'A pagar',
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [periodExpenses, kindFilter, search]);

  const totalShown = useMemo(
    () =>
      filteredExpenses.reduce(
        (acc, item) => acc + (Number(item.amount) || 0),
        0,
      ),
    [filteredExpenses],
  );

  const handleSubmit = async (payload: CreateExpenseRequest) => {
    setFormError(null);
    setActionError(null);
    try {
      if (editingExpense) {
        await update.mutateAsync({ id: editingExpense.id, data: payload });
        setEditingExpense(null);
      } else {
        await create.mutateAsync(payload);
      }
    } catch (error) {
      setFormError(translateApiError(error));
      throw error;
    }
  };

  const handleEdit = (expense: ExpenseDto) => {
    setFormError(null);
    setActionError(null);
    setEditingExpense(expense);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const handleDelete = async (expense: ExpenseDto) => {
    setActionError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Excluir este gasto geral?')
    ) {
      return;
    }

    try {
      await remove.mutateAsync(expense.id);
      if (editingExpense?.id === expense.id) {
        setEditingExpense(null);
        setFormError(null);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const columns = useMemo<DataTableColumn<ExpenseDto>[]>(
    () => [
      {
        key: 'date',
        label: 'Data',
        sortAccessor: (row) => row.date,
        render: (row) => formatDate(row.date),
      },
      {
        key: 'kind',
        label: 'Tipo',
        sortAccessor: (row) => kindLabel(row.kind),
        render: (row) => (
          <Badge variant={row.kind === 'INVESTMENT' ? 'warn' : 'default'}>
            {kindLabel(row.kind)}
          </Badge>
        ),
      },
      {
        key: 'category',
        label: 'Categoria',
        sortAccessor: (row) => row.category,
        render: (row) => row.category,
      },
      {
        key: 'description',
        label: 'Descrição',
        isCardTitle: true,
        sortAccessor: (row) => row.description,
        render: (row) => row.description,
      },
      {
        key: 'amount',
        label: 'Valor',
        alignRight: true,
        sortAccessor: (row) => Number(row.amount) || 0,
        render: (row) => formatCurrency(row.amount),
      },
      {
        key: 'paid',
        label: 'Status',
        sortAccessor: (row) => (row.isPaid ? 1 : 0),
        render: (row) =>
          row.isPaid ? (
            <Badge variant="pos">Pago</Badge>
          ) : (
            <Badge variant="neg">A pagar</Badge>
          ),
      },
      {
        key: 'actions',
        label: '',
        isAction: true,
        render: (row) => (
          <>
            <Button variant="edit" onClick={() => handleEdit(row)}>
              Editar
            </Button>
            <Button
              variant="danger"
              disabled={remove.isPending}
              onClick={() => void handleDelete(row)}
            >
              Excluir
            </Button>
          </>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [remove.isPending, editingExpense?.id],
  );

  const queryError = expensesQuery.isError
    ? translateApiError(expensesQuery.error)
    : null;

  const hasFilters = Boolean(
    search.trim() || kindFilter !== 'ALL' || period.from || period.to,
  );

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <div className="kpi-grid">
        <KpiCard
          title="Gastos operacionais"
          value={formatCurrency(stats.totalOp)}
          subtitle={`${stats.operationalCount} ${stats.operationalCount === 1 ? 'registro' : 'registros'}`}
        />
        <KpiCard
          title="Investimentos"
          tone="warn"
          value={formatCurrency(stats.totalInv)}
          subtitle={`${stats.investmentCount} ${stats.investmentCount === 1 ? 'registro' : 'registros'}`}
        />
        <KpiCard
          title="Total no período"
          value={formatCurrency(stats.totalAll)}
          subtitle={`${periodExpenses.length} ${periodExpenses.length === 1 ? 'gasto' : 'gastos'}`}
        />
      </div>

      <ExpenseForm
        categorySuggestions={categorySuggestions}
        editingExpense={editingExpense}
        onSubmit={handleSubmit}
        onCancelEdit={() => {
          setEditingExpense(null);
          setFormError(null);
        }}
        isSubmitting={create.isPending || update.isPending}
        errorMessage={formError}
      />

      {actionError || queryError ? (
        <div className="alert-card alert-danger" role="alert">
          <div className="alert-head" style={{ marginBottom: 0 }}>
            <span>{actionError ?? queryError}</span>
          </div>
        </div>
      ) : null}

      <div className="bar" role="group" aria-label="Filtrar por tipo de gasto">
        <span>Tipo:</span>
        <Button
          variant={kindFilter === 'ALL' ? 'primary' : 'secondary'}
          aria-pressed={kindFilter === 'ALL'}
          onClick={() => handleKindFilterChange('ALL')}
        >
          Todos ({periodExpenses.length})
        </Button>
        <Button
          variant={kindFilter === 'OPERATIONAL' ? 'primary' : 'secondary'}
          aria-pressed={kindFilter === 'OPERATIONAL'}
          onClick={() => handleKindFilterChange('OPERATIONAL')}
        >
          Operacionais ({stats.operationalCount})
        </Button>
        <Button
          variant={kindFilter === 'INVESTMENT' ? 'primary' : 'secondary'}
          aria-pressed={kindFilter === 'INVESTMENT'}
          onClick={() => handleKindFilterChange('INVESTMENT')}
        >
          Investimentos ({stats.investmentCount})
        </Button>
      </div>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Buscar gasto, categoria ou descrição..."
      />

      <DataTable
        rows={filteredExpenses}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          expensesQuery.isLoading
            ? 'Carregando gastos...'
            : 'Nenhum gasto no período.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          handleKindFilterChange('ALL');
          resetPeriod();
        }}
        footer={
          filteredExpenses.length > 0 ? (
            <tr>
              <td colSpan={4} className="tfoot-title">
                Total ({filteredExpenses.length}{' '}
                {filteredExpenses.length === 1 ? 'gasto' : 'gastos'})
              </td>
              <td data-label="Valor total" className="r">
                {formatCurrency(totalShown)}
              </td>
              <td colSpan={2} className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />
    </>
  );
}

export default function ExpensesPage() {
  return (
    <Suspense fallback={null}>
      <ExpensesPageContent />
    </Suspense>
  );
}
