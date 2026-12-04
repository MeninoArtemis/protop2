import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_KEY } from '@/lib/constants';
import { ThemeProvider } from '@/providers/theme-provider';
import { ThemeToggle } from './ThemeToggle';

describe('ThemeToggle & ThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('cycles Auto -> Claro -> Escuro -> Auto and syncs data-theme and localStorage', async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const btn = screen.getByRole('button', { name: 'Tema: Auto' });
    expect(document.documentElement.dataset.theme).toBeUndefined();

    await user.click(btn);
    expect(btn).toHaveTextContent('Tema: Claro');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_KEY)).toBe('light');

    await user.click(btn);
    expect(btn).toHaveTextContent('Tema: Escuro');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');

    await user.click(btn);
    expect(btn).toHaveTextContent('Tema: Auto');
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(window.localStorage.getItem(THEME_KEY)).toBe('auto');
  });

  it('restores saved theme from localStorage on mount', () => {
    window.localStorage.setItem(THEME_KEY, 'dark');

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    expect(screen.getByRole('button', { name: 'Tema: Escuro' })).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
