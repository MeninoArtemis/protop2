'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { KpiCard } from '@/components/molecules/KpiCard';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { PartnerCreditForm } from '@/components/organisms/finance/PartnerCreditForm';
import {
  usePartnerCreditMutations,
  usePartnerCredits,
} from '@/features/finance/use-finance-queries';
import { useLookups } from '@/features/inventory/use-inventory-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatDate } from '@/lib/formatters';
import type {
  CreatePartnerCreditRequest,
  PartnerCreditDto,
} from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão (mais recentes)' },
  { value: 'date:-1', label: 'Data (mais recente)' },
  { value: 'date:1', label: 'Data (mais antiga)' },
  { value: 'partner:1', label: 'Sócio (A–Z)' },
  { value: 'amount:-1', label: 'Valor (maior)' },
];

export default function PartnerCreditsPage() {
  const { period, setPeriod, resetPeriod } = usePeriod();
  const creditsQuery = usePartnerCredits(period);
  const allCreditsQuery = usePartnerCredits();
  const lookupsQuery = useLookups();
  const { create, update, remove } = usePartnerCreditMutations();

  const [search, setSearch] = useState('');
  const [editingCredit, setEditingCredit] = useState<PartnerCreditDto | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const periodItems = useMemo(
    () => creditsQuery.data?.items ?? [],
    [creditsQuery.data?.items],
  );
  const periodTotal = creditsQuery.data?.periodTotal ?? 0;
  const allTimeTotal = creditsQuery.data?.allTimeTotal ?? 0;
  const allCount = allCreditsQuery.data?.items.length ?? periodItems.length;

  const partnerSuggestions = useMemo(() => {
    const unique = new Set<string>();
    for (const partner of lookupsQuery.data?.partners ?? []) {
      if (partner.trim()) unique.add(partner.trim());
    }
    for (const item of allCreditsQuery.data?.items ?? []) {
      if (item.partnerName.trim()) unique.add(item.partnerName.trim());
    }
    return [...unique];
  }, [lookupsQuery.data?.partners, allCreditsQuery.data?.items]);

  const filteredCredits = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return periodItems;
    }
    return periodItems.filter((item) => {
      const searchable = [
        formatDate(item.date),
        item.partnerName,
        item.description,
        formatCurrency(item.amount),
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [periodItems, search]);

  const totalShown = useMemo(
    () =>
      filteredCredits.reduce(
        (acc, item) => acc + (Number(item.amount) || 0),
        0,
      ),
    [filteredCredits],
  );

  const handleSubmit = async (payload: CreatePartnerCreditRequest) => {
    setFormError(null);
    setActionError(null);
    try {
      if (editingCredit) {
        await update.mutateAsync({ id: editingCredit.id, data: payload });
        setEditingCredit(null);
      } else {
        await create.mutateAsync(payload);
      }
    } catch (error) {
      setFormError(translateApiError(error));
      throw error;
    }
  };

  const handleEdit = (credit: PartnerCreditDto) => {
    setFormError(null);
    setActionError(null);
    setEditingCredit(credit);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const handleDelete = async (credit: PartnerCreditDto) => {
    setActionError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Excluir este crédito de sócio?')
    ) {
      return;
    }

    try {
      await remove.mutateAsync(credit.id);
      if (editingCredit?.id === credit.id) {
        setEditingCredit(null);
        setFormError(null);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const columns = useMemo<DataTableColumn<PartnerCreditDto>[]>(
    () => [
      {
        key: 'date',
        label: 'Data',
        sortAccessor: (row) => row.date,
        render: (row) => formatDate(row.date),
      },
      {
        key: 'partner',
        label: 'Sócio',
        sortAccessor: (row) => row.partnerName,
        render: (row) => row.partnerName || 'Sócio',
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
        render: (row) => <b className="pos">{formatCurrency(row.amount)}</b>,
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
    [remove.isPending, editingCredit?.id],
  );

  const queryError = creditsQuery.isError
    ? translateApiError(creditsQuery.error)
    : null;

  const hasFilters = Boolean(search.trim() || period.from || period.to);

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <div className="kpi-grid">
        <KpiCard
          title="Crédito de sócio (período)"
          tone="pos"
          value={formatCurrency(periodTotal)}
          subtitle={`${periodItems.length} ${periodItems.length === 1 ? 'aporte' : 'aportes'}`}
        />
        <KpiCard
          title="Total acumulado (todos os períodos)"
          value={formatCurrency(allTimeTotal)}
          subtitle={`${allCount} ${allCount === 1 ? 'registro' : 'registros'}`}
        />
      </div>

      <PartnerCreditForm
        partnerSuggestions={partnerSuggestions}
        editingCredit={editingCredit}
        onSubmit={handleSubmit}
        onCancelEdit={() => {
          setEditingCredit(null);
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

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Buscar sócio ou descrição..."
      />

      <DataTable
        rows={filteredCredits}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          creditsQuery.isLoading
            ? 'Carregando créditos de sócio...'
            : 'Nenhum crédito de sócio no período.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          resetPeriod();
        }}
        footer={
          filteredCredits.length > 0 ? (
            <tr>
              <td colSpan={3} className="tfoot-title">
                Total ({filteredCredits.length}{' '}
                {filteredCredits.length === 1 ? 'crédito' : 'créditos'})
              </td>
              <td data-label="Valor total" className="r">
                {formatCurrency(totalShown)}
              </td>
              <td className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />
    </>
  );
}
