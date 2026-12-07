import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NAV_GROUPS, TABS } from '@/lib/constants';
import { AppSidebar } from './AppSidebar';

describe('AppSidebar', () => {
  it('renders all 5 category groups and 12 links, marking only the active link', () => {
    render(
      <AppSidebar
        activeHref="/materials"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        collapsed={false}
        mobileOpen={false}
        onToggleCollapse={vi.fn()}
        onCloseMobile={vi.fn()}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    expect(within(nav).getAllByRole('link')).toHaveLength(TABS.length);

    for (const group of NAV_GROUPS) {
      expect(within(nav).getByRole('group', { name: group.label })).toBeInTheDocument();
    }

    const activeLink = within(nav).getByRole('link', { name: /Estoque materiais/ });
    expect(activeLink).toHaveAttribute('href', '/materials');
    expect(activeLink).toHaveAttribute('aria-current', 'page');
    expect(activeLink).toHaveClass('on');

    const inactiveLink = within(nav).getByRole('link', { name: /Painel/ });
    expect(inactiveLink).not.toHaveAttribute('aria-current');
    expect(inactiveLink).not.toHaveClass('on');
  });

  it('marks only Cadastrar material as active when on /materials/new', () => {
    render(
      <AppSidebar
        activeHref="/materials/new"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        collapsed={false}
        mobileOpen={false}
        onToggleCollapse={vi.fn()}
        onCloseMobile={vi.fn()}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    const createLink = within(nav).getByRole('link', { name: /Cadastrar material/ });
    const listLink = within(nav).getByRole('link', { name: /Estoque materiais/ });

    expect(createLink).toHaveAttribute('href', '/materials/new');
    expect(createLink).toHaveAttribute('aria-current', 'page');
    expect(createLink).toHaveClass('on');

    expect(listLink).not.toHaveAttribute('aria-current');
    expect(listLink).not.toHaveClass('on');
  });

  it('conditionally renders the 3 TabBadges with matching counts and variants', () => {
    const { container, rerender } = render(
      <AppSidebar
        activeHref="/dashboard"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        collapsed={false}
        mobileOpen={false}
        onToggleCollapse={vi.fn()}
        onCloseMobile={vi.fn()}
      />,
    );

    expect(container.querySelectorAll('.tab-badge')).toHaveLength(0);

    rerender(
      <AppSidebar
        activeHref="/dashboard"
        badges={{ materials: 2, sales: 3, cashflow: 4 }}
        collapsed={false}
        mobileOpen={false}
        onToggleCollapse={vi.fn()}
        onCloseMobile={vi.fn()}
      />,
    );

    const materialsBadge = screen
      .getByRole('link', { name: /Estoque materiais/ })
      .querySelector('.tab-badge');
    expect(materialsBadge).toHaveTextContent('2');
    expect(materialsBadge).toHaveClass('warn');

    const salesBadge = screen
      .getByRole('link', { name: /Vendas/ })
      .querySelector('.tab-badge');
    expect(salesBadge).toHaveTextContent('3');
    expect(salesBadge).toHaveClass('warn');

    const cashflowBadge = screen
      .getByRole('link', { name: /Caixa e contas/ })
      .querySelector('.tab-badge');
    expect(cashflowBadge).toHaveTextContent('4');
    expect(cashflowBadge).toHaveClass('neg');
  });

  it('invokes onToggleCollapse, onCloseMobile on link click and close button, and renders collapsed state', async () => {
    const user = userEvent.setup();
    const onToggleCollapse = vi.fn();
    const onCloseMobile = vi.fn();

    const { container, rerender } = render(
      <AppSidebar
        activeHref="/dashboard"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        collapsed={false}
        mobileOpen
        userName="Factory Admin"
        onToggleCollapse={onToggleCollapse}
        onCloseMobile={onCloseMobile}
      />,
    );

    const collapseBtn = container.querySelector('#sidebar-collapse-toggle') as HTMLButtonElement;
    expect(collapseBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(collapseBtn);
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);

    const closeBtn = container.querySelector('#sidebar-close-btn') as HTMLButtonElement;
    await user.click(closeBtn);
    expect(onCloseMobile).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('link', { name: /Vendas/ }));
    expect(onCloseMobile).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Factory Admin')).toBeInTheDocument();

    rerender(
      <AppSidebar
        activeHref="/dashboard"
        badges={{ materials: 1, sales: 0, cashflow: 0 }}
        collapsed
        mobileOpen={false}
        onToggleCollapse={onToggleCollapse}
        onCloseMobile={onCloseMobile}
      />,
    );

    expect(container.querySelector('#sidebar-collapse-toggle')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('link', { name: /Estoque materiais/ })).toHaveAttribute(
      'title',
      'Estoque materiais',
    );
  });
});
