'use client';

import { useMemo, useState } from 'react';
import { Badge, type BadgeVariant } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { KpiCard } from '@/components/molecules/KpiCard';
import type { MobileSortOption } from '@/components/molecules/MobileSortSelect';
import { PeriodBar } from '@/components/molecules/PeriodBar';
import { SearchBar } from '@/components/molecules/SearchBar';
import {
  DataTable,
  type DataTableColumn,
} from '@/components/organisms/DataTable';
import { FinishedStockTable } from '@/components/organisms/commercial/FinishedStockTable';
import { ProductCatalogSection } from '@/components/organisms/commercial/ProductCatalogSection';
import { ProductionForm } from '@/components/organisms/commercial/ProductionForm';
import { UnitCostTable } from '@/components/organisms/commercial/UnitCostTable';
import {
  attainText,
  goalPct,
  goalsText,
  unitGoals,
  unitTotals,
} from '@/features/commercial/production-sales-math';
import {
  useAreaUnitCosts,
  useFinishedStock,
  useProductMutations,
  useProductionMutations,
  useProductions,
  useProducts,
} from '@/features/commercial/use-commercial-queries';
import { useLookups } from '@/features/inventory/use-inventory-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import { formatCurrency, formatDate, formatNumber } from '@/lib/formatters';
import type {
  CreateProductRequest,
  CreateProductionRequest,
  ProductionDto,
} from '@/types/contracts';

type LineFilter = 'all' | 'Linha 1' | 'Linha 2';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão (mais recentes)' },
  { value: 'date:-1', label: 'Data (mais recente)' },
  { value: 'date:1', label: 'Data (mais antiga)' },
  { value: 'line:1', label: 'Linha (1 → 2)' },
  { value: 'product:1', label: 'Produto (A–Z)' },
  { value: 'qty:-1', label: 'Produzido (maior)' },
  { value: 'pct:-1', label: '% da meta (maior)' },
];

function renderGoalBadge(pct: number | null) {
  if (pct === null) {
    return '—';
  }
  const variant: BadgeVariant = pct >= 100 ? 'pos' : pct >= 80 ? 'warn' : 'neg';
  return <Badge variant={variant}>{formatNumber(pct)}%</Badge>;
}

function getLineBadgeVariant(line: string): BadgeVariant {
  if (line === 'Linha 1') return 'pos';
  if (line === 'Linha 2') return 'warn';
  return 'default';
}

export default function ProductionsPage() {
  const { period, setPeriod, resetPeriod } = usePeriod();
  const productionsQuery = useProductions(period);
  const productsQuery = useProducts();
  const finishedStockQuery = useFinishedStock();
  const unitCostsQuery = useAreaUnitCosts(period);
  const lookupsQuery = useLookups();

  const productionMutations = useProductionMutations();
  const productMutations = useProductMutations();

  const [editingProduction, setEditingProduction] =
    useState<ProductionDto | null>(null);
  const [lineFilter, setLineFilter] = useState<LineFilter>('all');
  const [search, setSearch] = useState('');
  const [productionFormError, setProductionFormError] = useState<string | null>(
    null,
  );
  const [productFormError, setProductFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const productions = useMemo(
    () => productionsQuery.data ?? [],
    [productionsQuery.data],
  );
  const products = useMemo(
    () => productsQuery.data ?? [],
    [productsQuery.data],
  );
  const finishedStock = useMemo(
    () => finishedStockQuery.data ?? [],
    [finishedStockQuery.data],
  );
  const unitCosts = useMemo(
    () => unitCostsQuery.data ?? [],
    [unitCostsQuery.data],
  );

  const productSuggestions = useMemo(() => {
    const unique = new Set<string>();
    for (const item of products) {
      if (item.name.trim()) unique.add(item.name.trim());
    }
    for (const item of productions) {
      if (item.productName.trim()) unique.add(item.productName.trim());
    }
    return [...unique];
  }, [products, productions]);

  const areaSuggestions = useMemo(
    () => lookupsQuery.data?.areas ?? [],
    [lookupsQuery.data?.areas],
  );

  const line1 = useMemo(
    () => productions.filter((item) => item.line === 'Linha 1'),
    [productions],
  );
  const line2 = useMemo(
    () => productions.filter((item) => item.line === 'Linha 2'),
    [productions],
  );
  const goals = useMemo(() => unitGoals(productions), [productions]);
  const withGoalCount = useMemo(
    () => productions.filter((item) => Number(item.goal) > 0).length,
    [productions],
  );

  const costSummary = useMemo(() => {
    const allUnits = new Set(
      productions.map((item) => (item.unit || 'un').trim() || 'un'),
    );
    const costTotal = unitCosts.reduce(
      (acc, row) => acc + (Number(row.materialCost) || 0),
      0,
    );
    const totalQty = productions.reduce(
      (acc, item) => acc + (Number(item.quantity) || 0),
      0,
    );
    const singleUnit = allUnits.size === 1 ? [...allUnits][0] : null;
    const costPerUnit =
      singleUnit && costTotal > 0 && totalQty > 0
        ? costTotal / totalQty
        : null;

    const subtitle =
      costPerUnit !== null
        ? 'Consumo de material ÷ produzido'
        : productions.length === 0
          ? 'Sem produção no período'
          : allUnits.size > 1
            ? 'Unidades diferentes: veja por setor'
            : 'Sem consumo nos setores produzidos';

    return {
      value:
        costPerUnit !== null && singleUnit
          ? `${formatCurrency(costPerUnit)}/${singleUnit}`
          : '—',
      subtitle,
    };
  }, [productions, unitCosts]);

  const filteredProductions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return productions.filter((item) => {
      if (lineFilter !== 'all' && item.line !== lineFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      const searchable = [
        formatDate(item.date),
        item.line,
        item.productName,
        item.area,
        formatNumber(item.quantity),
        item.unit,
        item.goal ? formatNumber(item.goal) : '',
        item.notes ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [productions, lineFilter, search]);

  const footerMetrics = useMemo(() => {
    const footGoals = unitGoals(filteredProductions);
    const keys = Object.keys(footGoals);
    const footPct =
      keys.length === 1
        ? Math.round((footGoals[keys[0]].qty / footGoals[keys[0]].goal) * 100)
        : null;

    return {
      qtyText: unitTotals(
        filteredProductions,
        (item) => item.unit,
        (item) => item.quantity,
      ),
      goalsText: goalsText(footGoals),
      pct: footPct,
    };
  }, [filteredProductions]);

  const handleSubmitProduction = async (payload: CreateProductionRequest) => {
    setProductionFormError(null);
    setActionError(null);
    try {
      if (editingProduction) {
        await productionMutations.update.mutateAsync({
          id: editingProduction.id,
          data: payload,
        });
        setEditingProduction(null);
      } else {
        await productionMutations.create.mutateAsync(payload);
      }
    } catch (error) {
      setProductionFormError(translateApiError(error));
      throw error;
    }
  };

  const handleEditProduction = (item: ProductionDto) => {
    setProductionFormError(null);
    setActionError(null);
    setEditingProduction(item);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const handleDeleteProduction = async (item: ProductionDto) => {
    setActionError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Excluir este registro de produção?')
    ) {
      return;
    }

    try {
      await productionMutations.remove.mutateAsync(item.id);
      if (editingProduction?.id === item.id) {
        setEditingProduction(null);
        setProductionFormError(null);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const handleCreateProduct = async (payload: CreateProductRequest) => {
    setProductFormError(null);
    try {
      await productMutations.create.mutateAsync(payload);
    } catch (error) {
      setProductFormError(translateApiError(error));
      throw error;
    }
  };

  const handleUpdateProduct = async (
    id: string,
    payload: CreateProductRequest,
  ) => {
    setProductFormError(null);
    try {
      await productMutations.update.mutateAsync({ id, data: payload });
    } catch (error) {
      setProductFormError(translateApiError(error));
      throw error;
    }
  };

  const handleDeleteProduct = async (id: string) => {
    setProductFormError(null);
    try {
      await productMutations.remove.mutateAsync(id);
    } catch (error) {
      setProductFormError(translateApiError(error));
      throw error;
    }
  };

  const columns = useMemo<DataTableColumn<ProductionDto>[]>(
    () => [
      {
        key: 'date',
        label: 'Data',
        sortAccessor: (row) => row.date,
        render: (row) => formatDate(row.date),
      },
      {
        key: 'line',
        label: 'Linha',
        sortAccessor: (row) => row.line,
        render: (row) => (
          <Badge variant={getLineBadgeVariant(row.line)}>{row.line}</Badge>
        ),
      },
      {
        key: 'product',
        label: 'Produto',
        isCardTitle: true,
        sortAccessor: (row) => row.productName,
        render: (row) => row.productName,
      },
      {
        key: 'area',
        label: 'Setor / Máquina',
        sortAccessor: (row) => row.area,
        render: (row) => row.area,
      },
      {
        key: 'qty',
        label: 'Produzido',
        alignRight: true,
        sortAccessor: (row) => Number(row.quantity) || 0,
        render: (row) => (
          <>
            <b>{formatNumber(row.quantity)}</b> {row.unit}
          </>
        ),
      },
      {
        key: 'goal',
        label: 'Meta',
        alignRight: true,
        sortAccessor: (row) => Number(row.goal) || 0,
        render: (row) =>
          row.goal && row.goal > 0 ? formatNumber(row.goal) : '—',
      },
      {
        key: 'pct',
        label: '% da meta',
        alignRight: true,
        sortAccessor: (row) => {
          const pct = goalPct(row.quantity, row.goal);
          return pct === null ? -1 : pct;
        },
        render: (row) => renderGoalBadge(goalPct(row.quantity, row.goal)),
      },
      {
        key: 'notes',
        label: 'Observação',
        className: 'cut',
        render: (row) => (
          <span title={row.notes ?? ''}>{row.notes || '—'}</span>
        ),
      },
      {
        key: 'actions',
        label: '',
        isAction: true,
        render: (row) => (
          <>
            <Button variant="edit" onClick={() => handleEditProduction(row)}>
              Editar
            </Button>
            <Button
              variant="danger"
              disabled={productionMutations.remove.isPending}
              onClick={() => void handleDeleteProduction(row)}
            >
              Excluir
            </Button>
          </>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [productionMutations.remove.isPending, editingProduction?.id],
  );

  const queryError = productionsQuery.isError
    ? translateApiError(productionsQuery.error)
    : productsQuery.isError
      ? translateApiError(productsQuery.error)
      : finishedStockQuery.isError
        ? translateApiError(finishedStockQuery.error)
        : unitCostsQuery.isError
          ? translateApiError(unitCostsQuery.error)
          : null;

  const hasFilters = Boolean(
    search.trim() || lineFilter !== 'all' || period.from || period.to,
  );

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <div className="kpi-grid">
        <KpiCard
          title="Total produzido"
          value={unitTotals(
            productions,
            (item) => item.unit,
            (item) => item.quantity,
          )}
          subtitle={`${productions.length} ${productions.length === 1 ? 'registro' : 'registros'} no período`}
        />
        <KpiCard
          title="Produção Linha 1"
          tone="pos"
          value={unitTotals(
            line1,
            (item) => item.unit,
            (item) => item.quantity,
          )}
          subtitle={`${line1.length} ${line1.length === 1 ? 'registro' : 'registros'} · Meta: ${attainText(unitGoals(line1))}`}
        />
        <KpiCard
          title="Produção Linha 2"
          tone="warn"
          value={unitTotals(
            line2,
            (item) => item.unit,
            (item) => item.quantity,
          )}
          subtitle={`${line2.length} ${line2.length === 1 ? 'registro' : 'registros'} · Meta: ${attainText(unitGoals(line2))}`}
        />
        <KpiCard
          title="Custo de material / unidade"
          value={costSummary.value}
          subtitle={costSummary.subtitle}
        />
        <KpiCard
          title="Meta do período"
          value={goalsText(goals)}
          subtitle={`${withGoalCount} ${withGoalCount === 1 ? 'registro' : 'registros'} com meta`}
        />
        <KpiCard title="Atingimento da meta" value={attainText(goals)} />
      </div>

      <ProductionForm
        products={products}
        productSuggestions={productSuggestions}
        areaSuggestions={areaSuggestions}
        editingProduction={editingProduction}
        onSubmit={handleSubmitProduction}
        onCancelEdit={() => {
          setEditingProduction(null);
          setProductionFormError(null);
        }}
        isSubmitting={
          productionMutations.create.isPending ||
          productionMutations.update.isPending
        }
        errorMessage={productionFormError}
      />

      {actionError || queryError ? (
        <div className="alert-card alert-danger" role="alert">
          <div className="alert-head" style={{ marginBottom: 0 }}>
            <span>{actionError ?? queryError}</span>
          </div>
        </div>
      ) : null}

      <div className="bar">
        <span>Linha:</span>
        <Button
          variant={lineFilter === 'all' ? 'primary' : 'secondary'}
          onClick={() => setLineFilter('all')}
        >
          Todas ({productions.length})
        </Button>
        <Button
          variant={lineFilter === 'Linha 1' ? 'primary' : 'secondary'}
          onClick={() => setLineFilter('Linha 1')}
        >
          Linha 1 ({line1.length})
        </Button>
        <Button
          variant={lineFilter === 'Linha 2' ? 'primary' : 'secondary'}
          onClick={() => setLineFilter('Linha 2')}
        >
          Linha 2 ({line2.length})
        </Button>
      </div>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Buscar linha, produto, setor ou observação..."
      />

      <DataTable
        rows={filteredProductions}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          productionsQuery.isLoading
            ? 'Carregando produções...'
            : 'Nenhuma produção registrada no período.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          setLineFilter('all');
          resetPeriod();
        }}
        footer={
          filteredProductions.length > 0 ? (
            <tr>
              <td colSpan={4} className="tfoot-title">
                Total ({filteredProductions.length}{' '}
                {filteredProductions.length === 1 ? 'registro' : 'registros'})
              </td>
              <td data-label="Produzido total" className="r">
                {footerMetrics.qtyText}
              </td>
              <td data-label="Meta total" className="r">
                {footerMetrics.goalsText}
              </td>
              <td data-label="Atingimento" className="r">
                {renderGoalBadge(footerMetrics.pct)}
              </td>
              <td colSpan={2} className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />

      <FinishedStockTable
        items={finishedStock}
        isLoading={finishedStockQuery.isLoading}
      />

      <UnitCostTable
        items={unitCosts}
        productions={productions}
        isLoading={unitCostsQuery.isLoading}
      />

      <ProductCatalogSection
        products={products}
        isLoading={productsQuery.isLoading}
        isSubmitting={
          productMutations.create.isPending || productMutations.update.isPending
        }
        isDeleting={productMutations.remove.isPending}
        errorMessage={productFormError}
        onCreate={handleCreateProduct}
        onUpdate={handleUpdateProduct}
        onDelete={handleDeleteProduct}
        onClearError={() => setProductFormError(null)}
      />
    </>
  );
}
