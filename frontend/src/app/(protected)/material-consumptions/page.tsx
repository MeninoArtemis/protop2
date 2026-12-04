'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/atoms/Button';
import { EmptyMaterialsGuard } from '@/components/molecules/EmptyMaterialsGuard';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { ConsumptionForm } from '@/components/organisms/inventory/ConsumptionForm';
import {
  useLookups,
  useMaterialConsumptionMutations,
  useMaterialConsumptions,
  useMaterials,
} from '@/features/inventory/use-inventory-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatDate, formatNumber } from '@/lib/formatters';
import type {
  CreateMaterialConsumptionRequest,
  MaterialConsumptionItem,
} from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão (mais recentes)' },
  { value: 'date:-1', label: 'Data (mais recente)' },
  { value: 'date:1', label: 'Data (mais antiga)' },
  { value: 'mat:1', label: 'Material (A–Z)' },
  { value: 'area:1', label: 'Setor / Linha (A–Z)' },
  { value: 'qty:-1', label: 'Qtd (maior)' },
  { value: 'cost:-1', label: 'Custo (maior)' },
];

export default function MaterialConsumptionsPage() {
  const { period, setPeriod, resetPeriod } = usePeriod();
  const materialsQuery = useMaterials();
  const consumptionsQuery = useMaterialConsumptions(period);
  const lookupsQuery = useLookups();
  const { create, update, remove } = useMaterialConsumptionMutations();

  const [editingConsumption, setEditingConsumption] =
    useState<MaterialConsumptionItem | null>(null);
  const [search, setSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const materials = useMemo(
    () => materialsQuery.data ?? [],
    [materialsQuery.data],
  );
  const consumptions = useMemo(
    () => consumptionsQuery.data ?? [],
    [consumptionsQuery.data],
  );
  const areas = useMemo(
    () => lookupsQuery.data?.areas ?? [],
    [lookupsQuery.data],
  );

  const filteredConsumptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return consumptions;
    }

    return consumptions.filter((consumption) => {
      const searchable = [
        formatDate(consumption.date),
        consumption.materialName,
        consumption.area,
        formatNumber(consumption.quantity),
        formatCurrency(consumption.totalCost),
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [consumptions, search]);

  const totalQty = useMemo(
    () =>
      filteredConsumptions.reduce(
        (acc, item) => acc + (Number(item.quantity) || 0),
        0,
      ),
    [filteredConsumptions],
  );

  const totalCost = useMemo(
    () =>
      filteredConsumptions.reduce(
        (acc, item) => acc + (Number(item.totalCost) || 0),
        0,
      ),
    [filteredConsumptions],
  );

  const handleSubmit = async (payload: CreateMaterialConsumptionRequest) => {
    setFormError(null);
    setActionError(null);
    try {
      if (editingConsumption) {
        await update.mutateAsync({ id: editingConsumption.id, data: payload });
        setEditingConsumption(null);
      } else {
        await create.mutateAsync(payload);
      }
    } catch (error) {
      setFormError(translateApiError(error));
      throw error;
    }
  };

  const handleEdit = (consumption: MaterialConsumptionItem) => {
    setFormError(null);
    setActionError(null);
    setEditingConsumption(consumption);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const handleDelete = async (consumption: MaterialConsumptionItem) => {
    setActionError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Excluir este registro de consumo?')
    ) {
      return;
    }

    try {
      await remove.mutateAsync(consumption.id);
      if (editingConsumption?.id === consumption.id) {
        setEditingConsumption(null);
        setFormError(null);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const columns = useMemo<DataTableColumn<MaterialConsumptionItem>[]>(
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
        key: 'area',
        label: 'Setor / Linha',
        sortAccessor: (row) => row.area || '',
        render: (row) => row.area,
      },
      {
        key: 'qty',
        label: 'Qtd',
        alignRight: true,
        sortAccessor: (row) => row.quantity,
        render: (row) => formatNumber(row.quantity),
      },
      {
        key: 'cost',
        label: 'Custo',
        alignRight: true,
        sortAccessor: (row) => row.totalCost,
        render: (row) => formatCurrency(row.totalCost),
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
    [remove.isPending, editingConsumption?.id],
  );

  if (
    !materialsQuery.isLoading &&
    !materialsQuery.isError &&
    materials.length === 0
  ) {
    return <EmptyMaterialsGuard />;
  }

  const queryError = materialsQuery.isError
    ? translateApiError(materialsQuery.error)
    : consumptionsQuery.isError
      ? translateApiError(consumptionsQuery.error)
      : null;

  const hasFilters = Boolean(search.trim() || period.from || period.to);

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <ConsumptionForm
        materials={materials}
        areas={areas}
        editingConsumption={editingConsumption}
        onSubmit={handleSubmit}
        onCancelEdit={() => {
          setEditingConsumption(null);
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
        rows={filteredConsumptions}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          consumptionsQuery.isLoading
            ? 'Carregando consumos...'
            : 'Nenhum consumo no período.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          resetPeriod();
        }}
        footer={
          filteredConsumptions.length > 0 ? (
            <tr>
              <td colSpan={3} className="tfoot-title">
                Total ({filteredConsumptions.length}{' '}
                {filteredConsumptions.length === 1 ? 'registro' : 'registros'})
              </td>
              <td data-label="Qtd total" className="r">
                {formatNumber(totalQty)}
              </td>
              <td data-label="Custo total" className="r">
                {formatCurrency(totalCost)}
              </td>
              <td className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />
    </>
  );
}
