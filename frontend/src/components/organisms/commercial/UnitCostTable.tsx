'use client';

import { unitTotals } from '@/features/commercial/production-sales-math';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import type { AreaUnitCostDto, ProductionDto } from '@/types/contracts';

export interface UnitCostTableProps {
  items: readonly AreaUnitCostDto[];
  productions: readonly ProductionDto[];
  isLoading?: boolean;
}

export function UnitCostTable({
  items,
  productions,
  isLoading = false,
}: UnitCostTableProps) {
  const formatProduced = (row: AreaUnitCostDto): string => {
    if (row.unit) {
      return `${formatNumber(row.producedQuantity)} ${row.unit}`;
    }
    const key = row.area.trim().toLowerCase();
    const matching = productions.filter(
      (prod) => prod.area.trim().toLowerCase() === key,
    );
    if (matching.length > 0) {
      return unitTotals(
        matching,
        (prod) => prod.unit,
        (prod) => prod.quantity,
      );
    }
    return formatNumber(row.producedQuantity);
  };

  return (
    <>
      <h2 className="sec">Custo de material por unidade produzida</h2>
      <div
        className="card tw tw-cards"
        tabIndex={0}
        role="region"
        aria-label="Custo de material por unidade produzida"
      >
        <table>
          <thead>
            <tr>
              <th scope="col">Setor / Linha</th>
              <th scope="col" className="r">
                Produzido
              </th>
              <th scope="col" className="r">
                Consumo de material
              </th>
              <th scope="col" className="r">
                Custo por unidade
              </th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={4} className="empty">
                  {isLoading
                    ? 'Carregando custo por unidade...'
                    : 'Sem produção no período.'}
                </td>
              </tr>
            ) : (
              items.map((row) => (
                <tr key={row.area}>
                  <td data-label="Setor / Linha" className="card-title">
                    {row.area}
                  </td>
                  <td data-label="Produzido" className="r">
                    {formatProduced(row)}
                  </td>
                  <td data-label="Consumo de material" className="r">
                    {row.materialCost > 0
                      ? formatCurrency(row.materialCost)
                      : '—'}
                  </td>
                  <td data-label="Custo por unidade" className="r">
                    {row.unit &&
                    row.costPerUnit !== null &&
                    row.materialCost > 0 ? (
                      <>
                        <b>{formatCurrency(row.costPerUnit)}</b>/{row.unit}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="hint">
        Cruza o consumo de material com a produção do mesmo setor / linha no
        período. Use o mesmo nome de setor nos dois registros; setores com mais
        de uma unidade não têm custo por unidade.
      </p>
    </>
  );
}
