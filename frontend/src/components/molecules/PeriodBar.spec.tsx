import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PeriodBar } from './PeriodBar';

describe('PeriodBar', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 3, 18, 12, 0, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('applies Este mês, 30 dias, and Tudo presets', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <PeriodBar
        period={{ from: '', to: '' }}
        onChange={onChange}
        rightSlot={<button type="button">Imprimir</button>}
      />,
    );

    expect(screen.getByRole('button', { name: 'Imprimir' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Este mês' }));
    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-04-01',
      to: '2026-04-18',
    });

    await user.click(screen.getByRole('button', { name: '30 dias' }));
    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-03-19',
      to: '2026-04-18',
    });

    await user.click(screen.getByRole('button', { name: 'Tudo' }));
    expect(onChange).toHaveBeenLastCalledWith({
      from: '',
      to: '',
    });
  });

  it('emits manual from and to date changes', () => {
    const onChange = vi.fn();

    render(
      <PeriodBar
        period={{ from: '2026-04-01', to: '2026-04-18' }}
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByLabelText('Data inicial'), {
      target: { value: '2026-04-05' },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-04-05',
      to: '2026-04-18',
    });

    fireEvent.change(screen.getByLabelText('Data final'), {
      target: { value: '2026-04-20' },
    });
    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-04-01',
      to: '2026-04-20',
    });
  });
});
