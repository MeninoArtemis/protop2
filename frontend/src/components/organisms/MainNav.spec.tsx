import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { TABS } from '@/lib/constants';
import { MainNav } from './MainNav';

describe('MainNav', () => {
  it('renders all 12 links and marks only the active link with aria-current and .on', () => {
    render(
      <MainNav
        activeHref="/materials"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Navegação principal' });
    const links = within(nav).getAllByRole('link');
    expect(links).toHaveLength(TABS.length);

    const activeLink = within(nav).getByRole('link', {
      name: /Estoque materiais/,
    });
    expect(activeLink).toHaveAttribute('href', '/materials');
    expect(activeLink).toHaveAttribute('aria-current', 'page');
    expect(activeLink).toHaveClass('on');

    const inactiveLink = within(nav).getByRole('link', { name: /Painel/ });
    expect(inactiveLink).not.toHaveAttribute('aria-current');
    expect(inactiveLink).not.toHaveClass('on');
  });

  it('toggles mobile menu with #nav-toggle and closes when a link is clicked', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MainNav
        activeHref="/dashboard"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
      />,
    );

    const toggle = container.querySelector('#nav-toggle') as HTMLButtonElement;
    expect(toggle).toBeInTheDocument();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'main-nav-list');
    expect(toggle).toHaveTextContent('Painel');

    const navWrap = container.querySelector('.nav-wrap');
    expect(navWrap).not.toHaveClass('open');

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(navWrap).toHaveClass('open');

    const salesLink = screen.getByRole('link', { name: /Vendas/ });
    await user.click(salesLink);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(navWrap).not.toHaveClass('open');
  });

  it('conditionally renders the 3 TabBadges with matching counts and variants', () => {
    const { container, rerender } = render(
      <MainNav
        activeHref="/dashboard"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
      />,
    );

    expect(container.querySelectorAll('.tab-badge')).toHaveLength(0);

    rerender(
      <MainNav
        activeHref="/dashboard"
        badges={{ materials: 2, sales: 3, cashflow: 4 }}
      />,
    );

    const materialsLink = screen.getByRole('link', {
      name: /Estoque materiais/,
    });
    const materialsBadge = materialsLink.querySelector('.tab-badge');
    expect(materialsBadge).toHaveTextContent('2');
    expect(materialsBadge).toHaveClass('warn');

    const salesLink = screen.getByRole('link', { name: /Vendas/ });
    const salesBadge = salesLink.querySelector('.tab-badge');
    expect(salesBadge).toHaveTextContent('3');
    expect(salesBadge).toHaveClass('warn');

    const cashflowLink = screen.getByRole('link', { name: /Caixa e contas/ });
    const cashflowBadge = cashflowLink.querySelector('.tab-badge');
    expect(cashflowBadge).toHaveTextContent('4');
    expect(cashflowBadge).toHaveClass('neg');

    const dashboardLink = screen.getByRole('link', { name: /Painel/ });
    expect(dashboardLink.querySelector('.tab-badge')).not.toBeInTheDocument();
  });
});
