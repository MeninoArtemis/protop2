'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { EmptyMaterialsGuard } from '@/components/molecules/EmptyMaterialsGuard';
import { KpiCard } from '@/components/molecules/KpiCard';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { LossForm } from '@/components/organisms/inventory/LossForm';
import {
  useLookups,
  useMaterialLossMutations,
  useMaterialLosses,
  useMaterials,
} from '@/features/inventory/use-inventory-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatDate, formatNumber } from '@/lib/formatters';
import type {
  CreateMaterialLossRequest,
  LossKind,
  MaterialLossItem,
} from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão (mais recentes)' },
  { value: 'date:-1', label: 'Data (mais recente)' },
  { value: 'date:1', label: 'Data (mais antiga)' },
  { value: 'mat:1', label: 'Material (A–Z)' },
  { value: 'kind:1', label: 'Tipo (A–Z)' },
  { value: 'qty:-1', label: 'Qtd (maior)' },
  { value: 'cost:-1', label: 'Valor (maior)' },
];

function getLossKindLabel(kind: LossKind): string {
  return kind === 'RECYCLABLE' ? 'Reaproveitável' : 'Perda definitiva';
}

export default function MaterialLossesPage() {
  const { period, setPeriod, resetPeriod } = usePeriod();
  const materialsQuery = useMaterials();
  const lossesQuery = useMaterialLosses(period);
  const lookupsQuery = useLookups();
  const { create, update, remove } = useMaterialLossMutations();

  const [editingLoss, setEditingLoss] = useState<MaterialLossItem | null>(null);
  const [search, setSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const materials = useMemo(
    () => materialsQuery.data ?? [],
    [materialsQuery.data],
  );
  const losses = useMemo(
    () => lossesQuery.data?.items ?? [],
    [lossesQuery.data],
  );
  const areas = useMemo(
    () => lookupsQuery.data?.areas ?? [],
    [lookupsQuery.data],
  );

  const periodStats = useMemo(() => {
    let recyclableQty = 0;
    let definitiveQty = 0;
    let recyclableCost = 0;
    let definitiveCost = 0;

    for (const loss of losses) {
      const qty = Number(loss.quantity) || 0;
      const cost = Number(loss.totalCost) || 0;
      if (loss.kind === 'RECYCLABLE') {
        recyclableQty += qty;
        recyclableCost += cost;
      } else {
        definitiveQty += qty;
        definitiveCost += cost;
      }
    }

    const summary = lossesQuery.data?.summary;
    return {
      recyclableQty,
      definitiveQty,
      recyclableCost: summary?.recyclableCost ?? recyclableCost,
      definitiveCost: summary?.definitiveCost ?? definitiveCost,
      totalCost: summary?.totalCost ?? recyclableCost + definitiveCost,
    };
  }, [losses, lossesQuery.data?.summary]);

  const filteredLosses = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return losses;
    }

    return losses.filter((loss) => {
      const searchable = [
        formatDate(loss.date),
        loss.materialName,
        loss.area,
        getLossKindLabel(loss.kind),
        formatNumber(loss.quantity),
        formatCurrency(loss.totalCost),
        loss.reason,
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [losses, search]);

  const totalQty = useMemo(
    () =>
      filteredLosses.reduce(
        (acc, item) => acc + (Number(item.quantity) || 0),
        0,
      ),
    [filteredLosses],
  );

  const totalCost = useMemo(
    () =>
      filteredLosses.reduce(
        (acc, item) => acc + (Number(item.totalCost) || 0),
        0,
      ),
    [filteredLosses],
  );

  const handleSubmit = async (payload: CreateMaterialLossRequest) => {
    setFormError(null);
    setActionError(null);
    try {
      if (editingLoss) {
        await update.mutateAsync({ id: editingLoss.id, data: payload });
        setEditingLoss(null);
      } else {
        await create.mutateAsync(payload);
      }
    } catch (error) {
      setFormError(translateApiError(error));
      throw error;
    }
  };

  const handleEdit = (loss: MaterialLossItem) => {
    setFormError(null);
    setActionError(null);
    setEditingLoss(loss);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const handleDelete = async (loss: MaterialLossItem) => {
    setActionError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Excluir este registro de perda?')
    ) {
      return;
    }

    try {
      await remove.mutateAsync(loss.id);
      if (editingLoss?.id === loss.id) {
        setEditingLoss(null);
        setFormError(null);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const columns = useMemo<DataTableColumn<MaterialLossItem>[]>(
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
        label: 'Setor',
        sortAccessor: (row) => row.area || '',
        render: (row) => row.area,
      },
      {
        key: 'kind',
        label: 'Tipo',
        sortAccessor: (row) => getLossKindLabel(row.kind),
        render: (row) =>
          row.kind === 'RECYCLABLE' ? (
            <Badge variant="warn">Reaproveitável</Badge>
          ) : (
            <Badge variant="neg">Perda definitiva</Badge>
          ),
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
        label: 'Valor (R$)',
        alignRight: true,
        sortAccessor: (row) => row.totalCost,
        render: (row) => (
          <span className={row.kind === 'RECYCLABLE' ? 'warn' : 'neg'}>
            {formatCurrency(row.totalCost)}
          </span>
        ),
      },
      {
        key: 'reason',
        label: 'Motivo',
        sortAccessor: (row) => row.reason || '',
        render: (row) => row.reason,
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
    [remove.isPending, editingLoss?.id],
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
    : lossesQuery.isError
      ? translateApiError(lossesQuery.error)
      : null;

  const hasFilters = Boolean(search.trim() || period.from || period.to);

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <div className="kpi-grid">
        <KpiCard
          title="Total aparas e perdas (período)"
          value={formatCurrency(periodStats.totalCost)}
          tone="neg"
          subtitle={`${losses.length} ${losses.length === 1 ? 'registro' : 'registros'}`}
        />
        <KpiCard
          title="Aparas reaproveitáveis"
          value={formatCurrency(periodStats.recyclableCost)}
          tone="warn"
          subtitle={`${formatNumber(periodStats.recyclableQty)} kg/un para reprocessamento`}
        />
        <KpiCard
          title="Perda definitiva"
          value={formatCurrency(periodStats.definitiveCost)}
          tone="neg"
          subtitle={`${formatNumber(periodStats.definitiveQty)} kg/un não recuperáveis`}
        />
      </div>

      <LossForm
        materials={materials}
        areas={areas}
        editingLoss={editingLoss}
        onSubmit={handleSubmit}
        onCancelEdit={() => {
          setEditingLoss(null);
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
        placeholder="Buscar material, setor, tipo ou motivo..."
      />

      <DataTable
        rows={filteredLosses}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          lossesQuery.isLoading
            ? 'Carregando perdas...'
            : 'Nenhuma apara ou perda registrada no período.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          resetPeriod();
        }}
        footer={
          filteredLosses.length > 0 ? (
            <tr>
              <td colSpan={4} className="tfoot-title">
                Total ({filteredLosses.length}{' '}
                {filteredLosses.length === 1 ? 'registro' : 'registros'})
              </td>
              <td data-label="Qtd total" className="r">
                {formatNumber(totalQty)}
              </td>
              <td data-label="Valor total" className="r">
                <span className="neg">{formatCurrency(totalCost)}</span>
              </td>
              <td colSpan={2} className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />
    </>
  );
}
