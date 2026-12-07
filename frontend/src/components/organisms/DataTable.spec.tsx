import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DataTable, type DataTableColumn } from './DataTable';

interface SampleRow {
  id: string;
  name: string;
  qty: number;
}

const sampleRows: SampleRow[] = [
  { id: '1', name: 'PEBD', qty: 200 },
  { id: '2', name: 'PP', qty: 50 },
  { id: '3', name: 'Apara Azul', qty: 120 },
];

const columns: DataTableColumn<SampleRow>[] = [
  {
    key: 'name',
    label: 'Material',
    dataLabel: 'Material',
    isCardTitle: true,
    sortAccessor: (row) => row.name,
    render: (row) => row.name,
  },
  {
    key: 'qty',
    label: 'Quantidade',
    dataLabel: 'Qtd',
    alignRight: true,
    sortAccessor: (row) => row.qty,
    render: (row) => `${row.qty} kg`,
  },
  {
    key: 'actions',
    label: 'Ações',
    isAction: true,
    render: () => <button type="button">Editar</button>,
  },
];

describe('DataTable', () => {
  it('sorts rows on header click and updates aria-sort', async () => {
    const user = userEvent.setup();

    render(
      <DataTable
        rows={sampleRows}
        columns={columns}
        rowKey={(r) => r.id}
      />,
    );

    const qtyHeader = screen.getByRole('columnheader', { name: /Quantidade/i });
    expect(qtyHeader).toHaveAttribute('aria-sort', 'none');

    await user.click(within(qtyHeader).getByRole('button'));
    expect(qtyHeader).toHaveAttribute('aria-sort', 'ascending');

    const bodyRowsAsc = screen.getAllByRole('row').slice(1);
    expect(bodyRowsAsc.map((r) => r.textContent)).toEqual([
      expect.stringContaining('PP'),
      expect.stringContaining('Apara Azul'),
      expect.stringContaining('PEBD'),
    ]);

    await user.click(within(qtyHeader).getByRole('button'));
    expect(qtyHeader).toHaveAttribute('aria-sort', 'descending');

    const bodyRowsDesc = screen.getAllByRole('row').slice(1);
    expect(bodyRowsDesc.map((r) => r.textContent)).toEqual([
      expect.stringContaining('PEBD'),
      expect.stringContaining('Apara Azul'),
      expect.stringContaining('PP'),
    ]);
  });

  it('supports sorting via MobileSortSelect and sets data-label on cells', async () => {
    const user = userEvent.setup();

    const { container } = render(
      <DataTable
        rows={sampleRows}
        columns={columns}
        rowKey={(r) => r.id}
      />,
    );

    const select = screen.getByLabelText('Ordenar por');
    await user.selectOptions(select, 'name:1');

    const bodyRows = screen.getAllByRole('row').slice(1);
    expect(bodyRows[0]).toHaveTextContent('Apara Azul');
    expect(bodyRows[2]).toHaveTextContent('PP');

    const firstRowCells = within(bodyRows[0]).getAllByRole('cell');
    expect(firstRowCells[0]).toHaveAttribute('data-label', 'Material');
    expect(firstRowCells[0]).toHaveClass('card-title');
    expect(firstRowCells[1]).toHaveAttribute('data-label', 'Qtd');
    expect(firstRowCells[1]).toHaveClass('r');
    expect(firstRowCells[2]).toHaveClass('act');
    expect(container.querySelector('.tw-cards')).toBeInTheDocument();
  });

  it('renders empty state without filters and with Limpar filtros callback', async () => {
    const user = userEvent.setup();
    const onClearFilters = vi.fn();

    const { rerender } = render(
      <DataTable
        rows={[]}
        columns={columns}
        rowKey={(r) => r.id}
        emptyMessage="Nenhum material cadastrado."
      />,
    );

    expect(screen.getByText('Nenhum material cadastrado.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).not.toBeInTheDocument();

    rerender(
      <DataTable
        rows={[]}
        columns={columns}
        rowKey={(r) => r.id}
        emptyMessage="Nenhum material cadastrado."
        hasFilters
        onClearFilters={onClearFilters}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('renders optional tfoot', () => {
    const { container } = render(
      <DataTable
        rows={sampleRows}
        columns={columns}
        rowKey={(r) => r.id}
        footer={
          <tr>
            <td className="tfoot-title">Total</td>
            <td className="r">370 kg</td>
            <td className="tfoot-spacer" />
          </tr>
        }
      />,
    );

    const tfoot = container.querySelector('tfoot');
    expect(tfoot).toBeInTheDocument();
    expect(within(tfoot as HTMLElement).getByText('370 kg')).toBeInTheDocument();
  });
});
