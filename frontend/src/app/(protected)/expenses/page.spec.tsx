import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExpenseDto } from '@/types/contracts';
import ExpensesPage from './page';

const mockReplace = vi.fn();
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => '/expenses',
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@/features/shell/period-context', () => ({
  usePeriod: () => ({
    period: { from: '', to: '' },
    setPeriod: vi.fn(),
    resetPeriod: vi.fn(),
  }),
}));

vi.mock('@/features/inventory/use-inventory-queries', () => ({
  useLookups: () => ({ data: { expenseCategories: [] } }),
}));

const SAMPLE_EXPENSES: ExpenseDto[] = [
  {
    id: 'exp-1',
    date: '2026-12-01',
    kind: 'OPERATIONAL',
    category: 'Energia',
    description: 'Conta de luz',
    amount: 1200,
    isPaid: true,
    dueDate: null,
    createdById: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'exp-2',
    date: '2026-12-02',
    kind: 'INVESTMENT',
    category: 'Máquinas',
    description: 'Nova extrusora',
    amount: 50000,
    isPaid: false,
    dueDate: '2026-12-20',
    createdById: null,
    createdAt: '2026-12-02T00:00:00.000Z',
    updatedAt: '2026-12-02T00:00:00.000Z',
  },
];

vi.mock('@/features/finance/use-finance-queries', () => ({
  useExpenses: () => ({
    data: SAMPLE_EXPENSES,
    isLoading: false,
    error: null,
  }),
  useExpenseMutations: () => ({
    create: { mutateAsync: vi.fn(), isPending: false },
    update: { mutateAsync: vi.fn(), isPending: false },
    remove: { mutateAsync: vi.fn(), isPending: false },
  }),
}));

describe('ExpensesPage query-param filtering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSearchParams = new URLSearchParams();
  });

  it('pre-applies INVESTMENT filter from ?kind=INVESTMENT', () => {
    mockSearchParams = new URLSearchParams('kind=INVESTMENT');
    render(<ExpensesPage />);

    expect(
      screen.getByRole('button', { name: /Investimentos/ }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Nova extrusora')).toBeInTheDocument();
    expect(screen.queryByText('Conta de luz')).not.toBeInTheDocument();
  });

  it('falls back to ALL when ?kind= is invalid and updates URL when clicking a filter', async () => {
    const user = userEvent.setup();
    mockSearchParams = new URLSearchParams('kind=invalid');
    render(<ExpensesPage />);

    expect(screen.getByRole('button', { name: /Todos/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Conta de luz')).toBeInTheDocument();
    expect(screen.getByText('Nova extrusora')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Operacionais/ }));
    expect(mockReplace).toHaveBeenCalledWith('/expenses?kind=OPERATIONAL', {
      scroll: false,
    });
  });
});
