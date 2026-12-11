import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Input } from '../atoms/Input';
import { AlertCard } from './AlertCard';
import { EmptyTableState } from './EmptyTableState';
import { FormField } from './FormField';
import { KpiCard } from './KpiCard';
import { SearchBar } from './SearchBar';
import { SidebarNavGroup } from './SidebarNavGroup';
import { SidebarNavItem } from './SidebarNavItem';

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

  it('renders KpiCard as a div when href is omitted and as a link when href is provided', () => {
    const { rerender, container } = render(
      <KpiCard title="Saldo em estoque (custo)" value="R$ 10.000,00" />,
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(container.querySelector('.kpi-link-icon')).not.toBeInTheDocument();

    rerender(
      <KpiCard
        title="Crédito de sócio (período)"
        value="R$ 50.780,00"
        tone="pos"
        href="/partner-credits"
      />,
    );

    const link = screen.getByRole('link', {
      name: /Crédito de sócio \(período\)/,
    });
    expect(link).toHaveAttribute('href', '/partner-credits');
    expect(link).toHaveClass('kpi', 'kpi-link');
    expect(link.querySelector('.kpi-link-icon')).toBeInTheDocument();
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

  it('renders SidebarNavItem with active state, badge, collapsed attributes, and click callback', async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();

    const { rerender } = render(
      <SidebarNavItem
        href="/materials"
        label="Estoque materiais"
        icon="materials"
        isActive
        badge={{ count: 3, variant: 'warn' }}
        onNavigate={onNavigate}
      />,
    );

    const link = screen.getByRole('link', { name: /Estoque materiais/ });
    expect(link).toHaveAttribute('href', '/materials');
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveClass('sidebar-item', 'on');
    expect(link).not.toHaveAttribute('title');
    expect(link).not.toHaveAttribute('aria-label');

    const badge = link.querySelector('.tab-badge');
    expect(badge).toHaveTextContent('3');
    expect(badge).toHaveClass('warn');

    await user.click(link);
    expect(onNavigate).toHaveBeenCalledTimes(1);

    rerender(
      <SidebarNavItem
        href="/materials"
        label="Estoque materiais"
        icon="materials"
        isActive={false}
        collapsed
        badge={{ count: 3, variant: 'warn' }}
        onNavigate={onNavigate}
      />,
    );

    const collapsedLink = screen.getByRole('link', { name: 'Estoque materiais (3)' });
    expect(collapsedLink).not.toHaveAttribute('aria-current');
    expect(collapsedLink).toHaveClass('sidebar-item');
    expect(collapsedLink).not.toHaveClass('on');
    expect(collapsedLink).toHaveAttribute('title', 'Estoque materiais');
  });

  it('renders SidebarNavGroup heading when expanded and hides heading with divider when collapsed', () => {
    const { container, rerender } = render(
      <SidebarNavGroup label="Estoque" collapsed={false}>
        <span>Item 1</span>
      </SidebarNavGroup>,
    );

    const group = screen.getByRole('group', { name: 'Estoque' });
    expect(group).toBeInTheDocument();
    expect(screen.getByText('Item 1')).toBeInTheDocument();

    const heading = container.querySelector('.sidebar-group-title');
    expect(heading).toHaveTextContent('Estoque');
    expect(heading).not.toHaveAttribute('aria-hidden');
    expect(container.querySelector('.sidebar-group-divider')).toHaveAttribute('aria-hidden', 'true');

    rerender(
      <SidebarNavGroup label="Estoque" collapsed>
        <span>Item 1</span>
      </SidebarNavGroup>,
    );

    expect(container.querySelector('.sidebar-group-title')).toHaveAttribute('aria-hidden', 'true');
  });
});
