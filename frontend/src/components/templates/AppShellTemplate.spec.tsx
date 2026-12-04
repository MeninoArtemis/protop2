import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SIDEBAR_COLLAPSED_KEY } from '@/lib/constants';
import { AppShellTemplate } from './AppShellTemplate';

describe('AppShellTemplate', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders AppHeader with activeTabLabel as h1, userName, ThemeToggle, Sair button, and no status pill', () => {
    const { container } = render(
      <AppShellTemplate
        activeHref="/materials"
        activeTabLabel="Estoque materiais"
        userName="Factory Admin"
        badges={{ materials: 2, sales: 0, cashflow: 1 }}
        onLogout={vi.fn()}
      >
        <div>Conteúdo principal</div>
      </AppShellTemplate>,
    );

    const header = container.querySelector('header.topbar');
    expect(header).toBeInTheDocument();

    const heading = screen.getByRole('heading', {
      level: 1,
      name: 'Estoque materiais',
    });
    expect(header).toContainElement(heading);

    expect(within(header as HTMLElement).getByText('Factory Admin')).toBeInTheDocument();
    expect(
      within(header as HTMLElement).getByRole('button', { name: /Tema:/ }),
    ).toBeInTheDocument();
    expect(
      within(header as HTMLElement).getByRole('button', { name: 'Sair' }),
    ).toBeInTheDocument();

    expect(container.querySelector('.status-pill')).not.toBeInTheDocument();
    expect(screen.queryByText(/API conectada/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('main', { name: 'Estoque materiais' }),
    ).toHaveTextContent('Conteúdo principal');
  });

  it('toggles desktop collapse via #sidebar-collapse-toggle, persists state, and restores on mount', async () => {
    const user = userEvent.setup();

    const { container, unmount } = render(
      <AppShellTemplate
        activeHref="/dashboard"
        activeTabLabel="Painel"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        onLogout={vi.fn()}
      >
        <div>Dashboard</div>
      </AppShellTemplate>,
    );

    const shell = container.querySelector('.app-shell') as HTMLElement;
    const collapseBtn = container.querySelector(
      '#sidebar-collapse-toggle',
    ) as HTMLButtonElement;

    expect(shell).not.toHaveClass('sidebar-collapsed');
    expect(collapseBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(collapseBtn);
    expect(shell).toHaveClass('sidebar-collapsed');
    expect(collapseBtn).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe('true');

    unmount();

    const remounted = render(
      <AppShellTemplate
        activeHref="/dashboard"
        activeTabLabel="Painel"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        onLogout={vi.fn()}
      >
        <div>Dashboard</div>
      </AppShellTemplate>,
    );

    const restoredShell = remounted.container.querySelector(
      '.app-shell',
    ) as HTMLElement;
    const restoredCollapseBtn = remounted.container.querySelector(
      '#sidebar-collapse-toggle',
    ) as HTMLButtonElement;

    expect(restoredShell).toHaveClass('sidebar-collapsed');
    expect(restoredCollapseBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(restoredCollapseBtn);
    expect(restoredShell).not.toHaveClass('sidebar-collapsed');
    expect(restoredCollapseBtn).toHaveAttribute('aria-pressed', 'false');
    expect(window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY)).toBe('false');
  });

  it('opens mobile drawer via #sidebar-mobile-toggle and closes via backdrop, Escape, #sidebar-close-btn, and nav link click', async () => {
    const user = userEvent.setup();

    const { container } = render(
      <AppShellTemplate
        activeHref="/dashboard"
        activeTabLabel="Painel"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        onLogout={vi.fn()}
      >
        <div>Dashboard</div>
      </AppShellTemplate>,
    );

    const shell = container.querySelector('.app-shell') as HTMLElement;
    const mobileToggle = container.querySelector(
      '#sidebar-mobile-toggle',
    ) as HTMLButtonElement;
    const closeBtn = container.querySelector(
      '#sidebar-close-btn',
    ) as HTMLButtonElement;

    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false');
    expect(shell).not.toHaveClass('mobile-nav-open');
    expect(container.querySelector('.sidebar-backdrop')).not.toBeInTheDocument();

    // Close via backdrop click
    await user.click(mobileToggle);
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'true');
    expect(shell).toHaveClass('mobile-nav-open');
    const backdrop = container.querySelector('.sidebar-backdrop') as HTMLElement;
    expect(backdrop).toBeInTheDocument();

    await user.click(backdrop);
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false');
    expect(shell).not.toHaveClass('mobile-nav-open');
    expect(container.querySelector('.sidebar-backdrop')).not.toBeInTheDocument();

    // Close via Escape key
    await user.click(mobileToggle);
    expect(shell).toHaveClass('mobile-nav-open');
    await user.keyboard('{Escape}');
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false');
    expect(shell).not.toHaveClass('mobile-nav-open');

    // Close via #sidebar-close-btn
    await user.click(mobileToggle);
    expect(shell).toHaveClass('mobile-nav-open');
    await user.click(closeBtn);
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false');
    expect(shell).not.toHaveClass('mobile-nav-open');

    // Close via navigation link click
    await user.click(mobileToggle);
    expect(shell).toHaveClass('mobile-nav-open');
    await user.click(screen.getByRole('link', { name: /Vendas/ }));
    expect(mobileToggle).toHaveAttribute('aria-expanded', 'false');
    expect(shell).not.toHaveClass('mobile-nav-open');
  });

  it('calls onLogout when clicking Sair', async () => {
    const user = userEvent.setup();
    const onLogout = vi.fn();

    render(
      <AppShellTemplate
        activeHref="/dashboard"
        activeTabLabel="Painel"
        badges={{ materials: 0, sales: 0, cashflow: 0 }}
        onLogout={onLogout}
      >
        <div>Dashboard</div>
      </AppShellTemplate>,
    );

    await user.click(screen.getByRole('button', { name: 'Sair' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
