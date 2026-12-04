import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Input } from '../atoms/Input';
import { AlertCard } from './AlertCard';
import { EmptyTableState } from './EmptyTableState';
import { FormField } from './FormField';
import { KpiCard } from './KpiCard';
import { SearchBar } from './SearchBar';
import { StatusPill } from './StatusPill';

describe('Molecules', () => {
  it('renders FormField with connected label, hint, and error message', () => {
    render(
      <FormField
        label="Fornecedor"
        hint="Opcional"
        error="Campo obrigatório"
      >
        {(id) => <Input id={id} placeholder="Recicla Sul" />}
      </FormField>,
    );

    expect(screen.getByLabelText('Fornecedor')).toHaveAttribute('placeholder', 'Recicla Sul');
    expect(screen.getByText('Opcional')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Campo obrigatório');
  });

  it('handles SearchBar typing and quick clear button', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    const { rerender } = render(
      <SearchBar value="" onChange={onChange} placeholder="Buscar material..." />,
    );

    const input = screen.getByPlaceholderText('Buscar material...');
    expect(screen.queryByRole('button', { name: 'Limpar busca' })).not.toBeInTheDocument();

    await user.type(input, 'PE');
    expect(onChange).toHaveBeenCalledWith('P');

    rerender(
      <SearchBar value="PEBD" onChange={onChange} placeholder="Buscar material..." />,
    );
    const clearBtn = screen.getByRole('button', { name: 'Limpar busca' });
    await user.click(clearBtn);
    expect(onChange).toHaveBeenLastCalledWith('');
  });

  it('renders KpiCard with tone, subtitle, and highlight', () => {
    const { container } = render(
      <KpiCard
        title="Faturamento (período)"
        value="R$ 12.500,00"
        subtitle="4 vendas"
        tone="pos"
        highlight
      />,
    );

    const card = container.querySelector('.kpi');
    expect(card).toHaveClass('kpi-main');
    expect(screen.getByText('Faturamento (período)')).toBeInTheDocument();
    expect(screen.getByText('R$ 12.500,00')).toHaveClass('pos');
    expect(screen.getByText('4 vendas')).toBeInTheDocument();
  });

  it('renders AlertCard in warn and danger variants with tags and actions', () => {
    const { rerender } = render(
      <AlertCard
        variant="warn"
        title="Material abaixo do mínimo"
        tags={[{ label: 'PEBD', highlight: '10 kg' }]}
        actions={<button type="button">Ver estoque</button>}
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('alert-card');
    expect(alert).not.toHaveClass('alert-danger');
    expect(screen.getByText('Material abaixo do mínimo')).toBeInTheDocument();
    expect(screen.getByText('PEBD')).toBeInTheDocument();
    expect(screen.getByText('10 kg')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver estoque' })).toBeInTheDocument();

    rerender(<AlertCard variant="danger" title="Contas vencidas" />);
    expect(screen.getByRole('alert')).toHaveClass('alert-card', 'alert-danger');
  });

  it('renders StatusPill with aria-live="polite" and data-state', () => {
    const { container } = render(
      <StatusPill state="pending" text="Sincronizando..." />,
    );

    const pill = container.querySelector('.status-pill');
    expect(pill).toHaveAttribute('data-state', 'pending');
    const text = screen.getByText('Sincronizando...');
    expect(text).toHaveAttribute('aria-live', 'polite');
  });

  it('renders EmptyTableState with and without active filters', async () => {
    const user = userEvent.setup();
    const onClearFilters = vi.fn();

    const { rerender } = render(
      <table>
        <tbody>
          <EmptyTableState colSpan={4} message="Sem lançamentos." />
        </tbody>
      </table>,
    );

    expect(screen.getByText('Sem lançamentos.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Limpar filtros' })).not.toBeInTheDocument();

    rerender(
      <table>
        <tbody>
          <EmptyTableState
            colSpan={4}
            message="Sem lançamentos."
            hasFilters
            onClearFilters={onClearFilters}
          />
        </tbody>
      </table>,
    );

    expect(screen.getByText(/Nenhum resultado para os filtros ativos/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });
});
