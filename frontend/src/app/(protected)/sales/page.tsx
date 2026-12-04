'use client';

import { useMemo, useState } from 'react';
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
import { SaleForm } from '@/components/organisms/commercial/SaleForm';
import { unitTotals } from '@/features/commercial/production-sales-math';
import {
  useFinishedStock,
  useProductions,
  useProducts,
  useSaleMutations,
  useSales,
} from '@/features/commercial/use-commercial-queries';
import { useLookups } from '@/features/inventory/use-inventory-queries';
import { usePeriod } from '@/features/shell/period-context';
import { translateApiError } from '@/lib/api-errors';
import {
  formatCurrency,
  formatDate,
  formatNumber,
  getDueStatus,
} from '@/lib/formatters';
import type { CreateSaleRequest, SaleDto } from '@/types/contracts';

const MOBILE_SORT_OPTIONS: readonly MobileSortOption[] = [
  { value: '', label: 'Padrão (mais recentes)' },
  { value: 'date:-1', label: 'Data (mais recente)' },
  { value: 'date:1', label: 'Data (mais antiga)' },
  { value: 'product:1', label: 'Produto (A–Z)' },
  { value: 'customer:1', label: 'Cliente (A–Z)' },
  { value: 'total:-1', label: 'Total (maior)' },
  { value: 'paid:1', label: 'Situação (A receber primeiro)' },
];

function renderSaleStatusBadge(sale: SaleDto) {
  if (sale.isPaid) {
    return <Badge variant="pos">Recebido</Badge>;
  }
  if (sale.dueDate) {
    const status = getDueStatus(sale.dueDate);
    return (
      <Badge variant={status.cls}>
        A receber ({formatDate(sale.dueDate)})
      </Badge>
    );
  }
  return <Badge variant="warn">A receber</Badge>;
}

export default function SalesPage() {
  const { period, setPeriod, resetPeriod } = usePeriod();
  const periodSalesQuery = useSales(period);
  const allSalesQuery = useSales();
  const productsQuery = useProducts();
  const productionsQuery = useProductions();
  const finishedStockQuery = useFinishedStock();
  const lookupsQuery = useLookups();

  const { create, update, togglePaid, remove } = useSaleMutations();

  const [editingSale, setEditingSale] = useState<SaleDto | null>(null);
  const [search, setSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const periodSales = useMemo(
    () => periodSalesQuery.data ?? [],
    [periodSalesQuery.data],
  );
  const allSales = useMemo(
    () => allSalesQuery.data ?? [],
    [allSalesQuery.data],
  );
  const products = useMemo(
    () => productsQuery.data ?? [],
    [productsQuery.data],
  );
  const productions = useMemo(
    () => productionsQuery.data ?? [],
    [productionsQuery.data],
  );
  const finishedStock = useMemo(
    () => finishedStockQuery.data ?? [],
    [finishedStockQuery.data],
  );

  const productSuggestions = useMemo(() => {
    const unique = new Set<string>();
    for (const item of products) {
      if (item.name.trim()) unique.add(item.name.trim());
    }
    for (const item of productions) {
      if (item.productName.trim()) unique.add(item.productName.trim());
    }
    for (const item of allSales) {
      if (item.productName.trim()) unique.add(item.productName.trim());
    }
    return [...unique];
  }, [products, productions, allSales]);

  const customerSuggestions = useMemo(
    () => lookupsQuery.data?.customers ?? [],
    [lookupsQuery.data?.customers],
  );

  const kpis = useMemo(() => {
    const totalPeriod = periodSales.reduce(
      (acc, sale) => acc + (Number(sale.totalAmount) || 0),
      0,
    );
    const receivedPeriod = periodSales
      .filter((sale) => sale.isPaid)
      .reduce((acc, sale) => acc + (Number(sale.totalAmount) || 0), 0);
    const receivablePeriodList = periodSales.filter((sale) => !sale.isPaid);
    const receivablePeriod = receivablePeriodList.reduce(
      (acc, sale) => acc + (Number(sale.totalAmount) || 0),
      0,
    );
    const receivableAllList = allSales.filter((sale) => !sale.isPaid);
    const receivableAll = receivableAllList.reduce(
      (acc, sale) => acc + (Number(sale.totalAmount) || 0),
      0,
    );

    return {
      totalPeriod,
      receivedPeriod,
      receivablePeriod,
      receivablePeriodCount: receivablePeriodList.length,
      receivableAll,
      receivableAllCount: receivableAllList.length,
    };
  }, [periodSales, allSales]);

  const filteredSales = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return periodSales;
    }

    return periodSales.filter((sale) => {
      const statusText = sale.isPaid
        ? 'Recebido'
        : `A receber ${sale.dueDate ? formatDate(sale.dueDate) : ''}`;
      const searchable = [
        formatDate(sale.date),
        sale.productName,
        sale.customer ?? '',
        formatNumber(sale.quantity),
        sale.unit,
        formatCurrency(sale.totalAmount),
        statusText,
        sale.notes ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [periodSales, search]);

  const footerTotals = useMemo(() => {
    const qtyText = unitTotals(
      filteredSales,
      (sale) => sale.unit,
      (sale) => sale.quantity,
    );
    const discountTotal = filteredSales.reduce(
      (acc, sale) => acc + (Number(sale.discount) || 0),
      0,
    );
    const amountTotal = filteredSales.reduce(
      (acc, sale) => acc + (Number(sale.totalAmount) || 0),
      0,
    );
    return { qtyText, discountTotal, amountTotal };
  }, [filteredSales]);

  const handleSubmit = async (payload: CreateSaleRequest) => {
    setFormError(null);
    setActionError(null);
    try {
      if (editingSale) {
        await update.mutateAsync({ id: editingSale.id, data: payload });
        setEditingSale(null);
      } else {
        await create.mutateAsync(payload);
      }
    } catch (error) {
      setFormError(translateApiError(error));
      throw error;
    }
  };

  const handleEdit = (sale: SaleDto) => {
    setFormError(null);
    setActionError(null);
    setEditingSale(sale);
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  };

  const handleTogglePaid = async (sale: SaleDto) => {
    setActionError(null);
    try {
      const updated = await togglePaid.mutateAsync(sale.id);
      if (editingSale?.id === sale.id) {
        setEditingSale(updated);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const handleDelete = async (sale: SaleDto) => {
    setActionError(null);
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Excluir este registro de venda?')
    ) {
      return;
    }

    try {
      await remove.mutateAsync(sale.id);
      if (editingSale?.id === sale.id) {
        setEditingSale(null);
        setFormError(null);
      }
    } catch (error) {
      setActionError(translateApiError(error));
    }
  };

  const columns = useMemo<DataTableColumn<SaleDto>[]>(
    () => [
      {
        key: 'date',
        label: 'Data',
        sortAccessor: (row) => row.date,
        render: (row) => formatDate(row.date),
      },
      {
        key: 'product',
        label: 'Produto',
        isCardTitle: true,
        sortAccessor: (row) => row.productName,
        render: (row) => row.productName,
      },
      {
        key: 'customer',
        label: 'Cliente',
        sortAccessor: (row) => row.customer ?? '',
        render: (row) => row.customer || '—',
      },
      {
        key: 'qty',
        label: 'Qtd',
        alignRight: true,
        sortAccessor: (row) => Number(row.quantity) || 0,
        render: (row) => (
          <>
            <b>{formatNumber(row.quantity)}</b> {row.unit}
          </>
        ),
      },
      {
        key: 'unitPrice',
        label: 'Unitário',
        alignRight: true,
        sortAccessor: (row) => Number(row.unitPrice) || 0,
        render: (row) => formatCurrency(row.unitPrice),
      },
      {
        key: 'discount',
        label: 'Desconto',
        alignRight: true,
        sortAccessor: (row) => Number(row.discount) || 0,
        render: (row) =>
          Number(row.discount) > 0 ? formatCurrency(row.discount) : '—',
      },
      {
        key: 'total',
        label: 'Total',
        alignRight: true,
        sortAccessor: (row) => Number(row.totalAmount) || 0,
        render: (row) => <b className="pos">{formatCurrency(row.totalAmount)}</b>,
      },
      {
        key: 'paid',
        label: 'Situação',
        sortAccessor: (row) => (row.isPaid ? 1 : 0),
        render: (row) => renderSaleStatusBadge(row),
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
            {!row.isPaid ? (
              <Button
                variant="secondary"
                disabled={togglePaid.isPending}
                onClick={() => void handleTogglePaid(row)}
              >
                Receber
              </Button>
            ) : null}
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
    [remove.isPending, togglePaid.isPending, editingSale?.id],
  );

  const queryError = periodSalesQuery.isError
    ? translateApiError(periodSalesQuery.error)
    : allSalesQuery.isError
      ? translateApiError(allSalesQuery.error)
      : finishedStockQuery.isError
        ? translateApiError(finishedStockQuery.error)
        : null;

  const hasFilters = Boolean(search.trim() || period.from || period.to);

  return (
    <>
      <PeriodBar period={period} onChange={setPeriod} />

      <div className="kpi-grid">
        <KpiCard
          title="Faturamento (período)"
          highlight
          tone="pos"
          value={formatCurrency(kpis.totalPeriod)}
          subtitle={`${periodSales.length} ${periodSales.length === 1 ? 'venda' : 'vendas'} no período`}
        />
        <KpiCard
          title="Recebido no período"
          value={formatCurrency(kpis.receivedPeriod)}
        />
        <KpiCard
          title="A receber (período)"
          tone={kpis.receivablePeriod > 0 ? 'warn' : 'default'}
          value={formatCurrency(kpis.receivablePeriod)}
          subtitle={`${kpis.receivablePeriodCount} ${kpis.receivablePeriodCount === 1 ? 'venda em aberto' : 'vendas em aberto'}`}
        />
        <KpiCard
          title="Total a receber (geral)"
          tone={kpis.receivableAll > 0 ? 'warn' : 'default'}
          value={formatCurrency(kpis.receivableAll)}
          subtitle={`${kpis.receivableAllCount} ${kpis.receivableAllCount === 1 ? 'título em aberto' : 'títulos em aberto'}`}
        />
      </div>

      <SaleForm
        products={products}
        productSuggestions={productSuggestions}
        customerSuggestions={customerSuggestions}
        finishedStock={finishedStock}
        editingSale={editingSale}
        onSubmit={handleSubmit}
        onCancelEdit={() => {
          setEditingSale(null);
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
        placeholder="Buscar produto, cliente, situação ou observação..."
      />

      <DataTable
        rows={filteredSales}
        columns={columns}
        rowKey={(row) => row.id}
        mobileSortOptions={MOBILE_SORT_OPTIONS}
        emptyMessage={
          periodSalesQuery.isLoading
            ? 'Carregando vendas...'
            : 'Nenhuma venda registrada no período.'
        }
        hasFilters={hasFilters}
        onClearFilters={() => {
          setSearch('');
          resetPeriod();
        }}
        footer={
          filteredSales.length > 0 ? (
            <tr>
              <td colSpan={3} className="tfoot-title">
                Total ({filteredSales.length}{' '}
                {filteredSales.length === 1 ? 'venda' : 'vendas'})
              </td>
              <td data-label="Qtd total" className="r">
                {footerTotals.qtyText}
              </td>
              <td className="tfoot-spacer" />
              <td data-label="Desconto total" className="r">
                {footerTotals.discountTotal > 0
                  ? formatCurrency(footerTotals.discountTotal)
                  : '—'}
              </td>
              <td data-label="Total vendas" className="r">
                {formatCurrency(footerTotals.amountTotal)}
              </td>
              <td colSpan={3} className="tfoot-spacer" />
            </tr>
          ) : undefined
        }
      />
    </>
  );
}
