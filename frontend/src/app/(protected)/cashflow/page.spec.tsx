import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CashflowItem } from '@/types/contracts';
import CashflowPage from './page';

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => '/cashflow',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/features/shell/period-context', () => ({
  usePeriod: () => ({
    period: { from: '', to: '' },
    setPeriod: vi.fn(),
    resetPeriod: vi.fn(),
  }),
}));

const SAMPLE_ITEMS: CashflowItem[] = [
  {
    sourceType: 'EXPENSE',
    sourceId: 'exp-1',
    flow: 'PAYABLE',
    date: '2026-12-01',
    dueDate: '2026-12-15',
    description: 'Fornecedor Alpha',
    amount: 3500,
    dueStatus: 'ON_TIME',
  },
  {
    sourceType: 'SALE',
    sourceId: 'sale-1',
    flow: 'RECEIVABLE',
    date: '2026-12-02',
    dueDate: '2026-12-20',
    description: 'Cliente Beta',
    amount: 8200,
    dueStatus: 'ON_TIME',
  },
];

vi.mock('@/features/finance/use-finance-queries', () => ({
  useCashflow: () => ({
    data: {
      items: SAMPLE_ITEMS,
      totalPayable: 3500,
      totalReceivable: 8200,
      projectedNet: 4700,
    },
    isLoading: false,
    error: null,
  }),
  useToggleCashflowPaid: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}));

describe('CashflowPage query-param filtering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it('pre-applies RECEIVABLE filter from ?flow=RECEIVABLE', () => {
    mockSearchParams = new URLSearchParams('flow=RECEIVABLE');
    render(<CashflowPage />);

    expect(screen.getByRole('button', { name: 'A receber' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Cliente Beta')).toBeInTheDocument();
    expect(screen.queryByText('Fornecedor Alpha')).not.toBeInTheDocument();
  });

  it('falls back to ALL when ?flow= is invalid and updates URL when clicking a filter', async () => {
    const user = userEvent.setup();
    mockSearchParams = new URLSearchParams('flow=bogus');
    render(<CashflowPage />);

    const filterGroup = screen.getByRole('group', {
      name: 'Filtrar fluxo de caixa',
    });
    expect(
      within(filterGroup).getByRole('button', { name: 'Tudo' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Fornecedor Alpha')).toBeInTheDocument();
    expect(screen.getByText('Cliente Beta')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'A pagar' }));
    expect(mockReplace).toHaveBeenCalledWith('/cashflow?flow=PAYABLE', {
      scroll: false,
    });
  });
});
