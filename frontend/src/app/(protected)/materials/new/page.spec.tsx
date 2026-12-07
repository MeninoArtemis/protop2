import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/lib/api-errors';
import NewMaterialPage from './page';

const mockPush = vi.fn();
const mockUseMaterialMutations = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock('@/features/inventory/use-inventory-queries', () => ({
  useMaterialMutations: () => mockUseMaterialMutations(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}));

describe('NewMaterialPage', () => {
  const createMutateAsync = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMaterialMutations.mockReturnValue({
      create: { mutateAsync: createMutateAsync, isPending: false },
      update: { mutateAsync: vi.fn(), isPending: false },
      remove: { mutateAsync: vi.fn(), isPending: false },
    });
  });

  it('creates a material, resets the form, and shows a success toast with a link action to /materials', async () => {
    const user = userEvent.setup();
    createMutateAsync.mockResolvedValue({ id: 'mat-new' });

    render(<NewMaterialPage />);

    expect(
      screen.getByRole('link', { name: /Voltar para estoque de materiais/ }),
    ).toHaveAttribute('href', '/materials');

    await user.type(screen.getByLabelText('Nome do material'), 'PEAD Reciclado');
    await user.selectOptions(screen.getByLabelText('Unidade'), 'fardo');
    await user.click(screen.getByRole('button', { name: 'Salvar material' }));

    expect(createMutateAsync).toHaveBeenCalledWith({
      name: 'PEAD Reciclado',
      category: null,
      unit: 'fardo',
      minStock: 0,
      supplier: null,
    });

    expect(screen.getByLabelText('Nome do material')).toHaveValue('');
    expect(mockToastSuccess).toHaveBeenCalledTimes(1);
    const [message, options] = mockToastSuccess.mock.calls[0] as [
      string,
      { action?: { label: string; onClick: () => void } },
    ];
    expect(message).toBe('Material cadastrado com sucesso!');
    expect(options?.action?.label).toBe('Ver estoque');
    options?.action?.onClick();
    expect(mockPush).toHaveBeenCalledWith('/materials');
  });

  it('shows translated API error and does not fire toast when create fails', async () => {
    const user = userEvent.setup();
    createMutateAsync.mockRejectedValue(new ApiClientError(400, 'Bad Request'));

    render(<NewMaterialPage />);

    await user.type(screen.getByLabelText('Nome do material'), 'PEAD');
    await user.click(screen.getByRole('button', { name: 'Salvar material' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Dados inválidos no formulário. Verifique os campos preenchidos e tente novamente.',
    );
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });
});
