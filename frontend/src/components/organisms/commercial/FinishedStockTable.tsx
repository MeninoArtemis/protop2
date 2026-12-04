'use client';

import { Badge, type BadgeVariant } from '@/components/atoms/Badge';
import { formatNumber } from '@/lib/formatters';
import type {
  FinishedStockItemDto,
  FinishedStockStatus,
} from '@/types/contracts';

const STATUS_META: Record<
  FinishedStockStatus,
  { variant: BadgeVariant; label: string }
> = {
  AVAILABLE: { variant: 'pos', label: 'Disponível' },
  ZERO: { variant: 'warn', label: 'Zerado' },
  OVER_SOLD: { variant: 'neg', label: 'Acima do produzido' },
};

export interface FinishedStockTableProps {
  items: readonly FinishedStockItemDto[];
  isLoading?: boolean;
}

export function FinishedStockTable({
  items,
  isLoading = false,
}: FinishedStockTableProps) {
  return (
    <>
      <h2 className="sec">Saldo de produto acabado (Produzido × Vendido)</h2>
      <div
        className="card tw tw-cards"
        tabIndex={0}
        role="region"
        aria-label="Saldo de produto acabado"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Produto</th>
              <th scope="col" className="r">
                Produzido
              </th>
              <th scope="col" className="r">
                Vendido
              </th>
              <th scope="col" className="r">
                Saldo em estoque
              </th>
              <th scope="col">Situação</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="empty">
                  {isLoading
                    ? 'Carregando saldo de produto acabado...'
                    : 'Nenhum produto produzido ou vendido ainda.'}
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const meta = STATUS_META[item.status] ?? STATUS_META.ZERO;
                return (
                  <tr key={item.productName}>
                    <td data-label="Produto" className="card-title">
                      {item.productName}
                    </td>
                    <td data-label="Produzido" className="r">
                      {formatNumber(item.producedQuantity)} {item.unit}
                    </td>
                    <td data-label="Vendido" className="r">
                      {formatNumber(item.soldQuantity)} {item.unit}
                    </td>
                    <td data-label="Saldo em estoque" className="r">
                      <b className={meta.variant}>
                        {formatNumber(item.stockQuantity)}
                      </b>{' '}
                      {item.unit}
                    </td>
                    <td data-label="Situação">
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
