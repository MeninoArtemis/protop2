'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { EmptyMaterialsGuard } from '@/components/molecules/EmptyMaterialsGuard';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { EntryForm } from '@/components/organisms/inventory/EntryForm';
import {
  useMaterialEntries,
  useMaterialEntryMutations,
  useMaterials,
} from '@/features/inventory/use-inventory-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatDate, formatNumber } from '@/lib/formatters';
import type {
  CreateMaterialEntryRequest,
  MaterialEntryItem,
} from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão (mais recentes)' },
  { value: 'date:-1', label: 'Data (mais recente)' },
  { value: 'date:1', label: 'Data (mais antiga)' },
  { value: 'mat:1', label: 'Material (A–Z)' },
  { value: 'mat:-1', label: 'Material (Z–A)' },
  { value: 'qty:-1', label: 'Qtd (maior)' },
  { value: 'qty:1', label: 'Qtd (menor)' },
  { value: 'total:-1', label: 'Gasto total (maior)' },
  { value: 'total:1', label: 'Gasto total (menor)' },
  { value: 'supplier:1', label: 'Fornecedor (A–Z)' },
  { value: 'paid:1', label: 'Status (A pagar primeiro)' },
  { value: 'paid:-1', label: 'Status (Pago primeiro)' },
];

export default function MaterialEntriesPage() {
  const { period, setPeriod, resetPeriod } = usePeriod();
  const materialsQuery = useMaterials();
  const entriesQuery = useMaterialEntries(period);
  const { create, update, togglePaid, remove } = useMaterialEntryMutations();

  const [editingEntry, setEditingEntry] = useState<MaterialEntryItem | null>(
    null,
  );
  const [search, setSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const materials = useMemo(
    () => materialsQuery.data ?? [],
    [materialsQuery.data],
  );
  const entries = useMemo(() => entriesQuery.data ?? [], [entriesQuery.data]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return entries;
    }

    return entries.filter((entry) => {
      const searchable = [
        formatDate(entry.date),
        entry.materialName,
        formatNumber(entry.quantity),
        formatCurrency(entry.totalAmount),
        entry.supplier || '—',
        entry.isPaid ? 'Pago' : 'A pagar',
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [entries, search]);

  const totalQty = useMemo(
    () =>
      filteredEntries.reduce(
        (acc, entry) => acc + (Number(entry.quantity) || 0),
        0,
      ),
    [filteredEntries],
  );

  const totalAmount = useMemo(
    () =>
      filteredEntries.reduce(
        (acc, entry) => acc + (Number(entry.totalAmount) || 0),
        0,
      ),
    [filteredEntries],
  );

  const handleSubmit = async (payload: CreateMaterialEntryRequest) => {
    setFormError(null);
    setActionError(null);
    try {
      if (editingEntry) {
        await update.mutateAsync({ id: editingEntry.id, data: payload });
        setEditingEntry(null);
      } else {
        await create.mutateAsync(payload);
      }
    } catch (error) {
      setFormError(translateApiError(error));
      throw error;
    }
  };

  const handleEdit = (entry: MaterialEntryItem) => {
    setFormError(null);
    setActionError(null);
    setEditingEntry(entry);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const handleTogglePaid = async (entry: MaterialEntryItem) => {
    setActionError(null);
    try {
      const updated = await togglePaid.mutateAsync(entry.id);
      if (editingEntry?.id === entry.id) {
        setEditingEntry(updated);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const handleDelete = async (entry: MaterialEntryItem) => {
    setActionError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Excluir esta entrada de material?')
    ) {
      return;
    }

    try {
      await remove.mutateAsync(entry.id);
      if (editingEntry?.id === entry.id) {
        setEditingEntry(null);
        setFormError(null);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const columns = useMemo<DataTableColumn<MaterialEntryItem>[]>(
    () => [
      {
        key: 'date',
        label: 'Data',
        sortAccessor: (row) => row.date,
        render: (row) => formatDate(row.date),
      },
      {
        key: 'mat',
        label: 'Material',
        isCardTitle: true,
        sortAccessor: (row) => row.materialName,
        render: (row) => row.materialName,
      },
      {
        key: 'qty',
        label: 'Qtd',
        alignRight: true,
        sortAccessor: (row) => row.quantity,
        render: (row) => formatNumber(row.quantity),
      },
      {
        key: 'total',
        label: 'Gasto total',
        alignRight: true,
        sortAccessor: (row) => row.totalAmount,
        render: (row) => formatCurrency(row.totalAmount),
      },
      {
        key: 'supplier',
        label: 'Fornecedor',
        sortAccessor: (row) => row.supplier ?? '',
        render: (row) => row.supplier || '—',
      },
      {
        key: 'paid',
        label: 'Status',
        sortAccessor: (row) => (row.isPaid ? 1 : 0),
        render: (row) => (
          <button
            type="button"
            onClick={() => void handleTogglePaid(row)}
            disabled={togglePaid.isPending}
            title={row.isPaid ? 'Marcar como a pagar' : 'Marcar como pago'}
            style={{
              background: 'transparent',
              border: 0,
              padding: 0,
              cursor: 'pointer',
            }}
          >
            {row.isPaid ? (
              <Badge variant="pos">Pago</Badge>
            ) : (
              <Badge variant="neg">A pagar</Badge>
            )}
          </button>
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
    [remove.isPending, togglePaid.isPending, editingEntry?.id],
  );

  if (!materialsQuery.isLoading && !materialsQuery.isError && materials.length === 0) {
    return <EmptyMaterialsGuard />;
  }

  const queryError = materialsQuery.isError
    ? translateApiError(materialsQuery.error)
    : entriesQuery.isError
      ? translateApiError(entriesQuery.error)
      : null;

  const hasFilters = Boolean(search.trim() || period.from || period.to);

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <EntryForm
        materials={materials}
        editingEntry={editingEntry}
        onSubmit={handleSubmit}
        onCancelEdit={() => {
          setEditingEntry(null);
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

      <SearchBar value={search} onChange={setSearch} />

      <DataTable
        rows={filteredEntries}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          entriesQuery.isLoading
            ? 'Carregando entradas...'
            : 'Nenhuma entrada no período.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          resetPeriod();
        }}
        footer={
          filteredEntries.length > 0 ? (
            <tr>
              <td colSpan={2} className="tfoot-title">
                Total ({filteredEntries.length}{' '}
                {filteredEntries.length === 1 ? 'entrada' : 'entradas'})
              </td>
              <td data-label="Qtd total" className="r">
                {formatNumber(totalQty)}
              </td>
              <td data-label="Gasto total" className="r">
                {formatCurrency(totalAmount)}
              </td>
              <td colSpan={3} className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />
    </>
  );
}
