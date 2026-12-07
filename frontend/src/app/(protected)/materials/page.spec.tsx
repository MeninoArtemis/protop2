import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/lib/api-errors';
import type { MaterialItem } from '@/types/contracts';
import MaterialsPage from './page';

const mockUseMaterials = vi.fn();
const mockUseMaterialMutations = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock('@/features/inventory/use-inventory-queries', () => ({
  useMaterials: () => mockUseMaterials(),
  useMaterialMutations: () => mockUseMaterialMutations(),
}));

vi.mock('sonner', () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}));

beforeAll(() => {
  if (typeof HTMLDialogElement !== 'undefined') {
    if (!HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.setAttribute('open', '');
      };
    }
    if (!HTMLDialogElement.prototype.close) {
      HTMLDialogElement.prototype.close = function close() {
        this.removeAttribute('open');
      };
    }
  }
});

const SAMPLE_MATERIALS: MaterialItem[] = [
  {
    id: 'mat-1',
    name: 'PEBD Virgem',
    category: 'Matéria-prima',
    unit: 'kg',
    minStock: 50,
    supplier: 'Braskem',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    boughtQuantity: 0,
    boughtCost: 0,
    usedQuantity: 0,
    lostQuantity: 0,
    stock: 0,
    averageCost: 0,
    stockValue: 0,
    isLowStock: true,
    hasMovements: false,
  },
  {
    id: 'mat-2',
    name: 'Pigmento Azul',
    category: 'Aditivos e Pigmentos',
    unit: 'g',
    minStock: 200,
    supplier: 'ColorMix',
    createdAt: '2026-01-02T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    boughtQuantity: 1000,
    boughtCost: 500,
    usedQuantity: 250,
    lostQuantity: 0,
    stock: 750,
    averageCost: 0.5,
    stockValue: 375,
    isLowStock: false,
    hasMovements: true,
  },
];

describe('MaterialsPage', () => {
  const updateMutateAsync = vi.fn();
  const removeMutateAsync = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockUseMaterials.mockReturnValue({
      data: SAMPLE_MATERIALS,
      isLoading: false,
      isError: false,
      error: null,
    });
    mockUseMaterialMutations.mockReturnValue({
      create: { mutateAsync: vi.fn(), isPending: false },
      update: { mutateAsync: updateMutateAsync, isPending: false },
      remove: { mutateAsync: removeMutateAsync, isPending: false },
    });
  });

  it('renders only the list view with a shortcut link to /materials/new and no inline create form', () => {
    render(<MaterialsPage />);

    expect(
      screen.queryByRole('heading', { name: 'Cadastrar material / insumo' }),
    ).not.toBeInTheDocument();

    const newLink = screen.getByRole('link', { name: /Novo material/ });
    expect(newLink).toHaveAttribute('href', '/materials/new');
  });

  it('opens MaterialEditModal without scrolling, submits update, closes modal, and shows toast', async () => {
    const user = userEvent.setup();
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    updateMutateAsync.mockResolvedValue({ ...SAMPLE_MATERIALS[0], name: 'PEBD Premium' });

    render(<MaterialsPage />);

    const editButtons = screen.getAllByRole('button', { name: 'Editar' });
    await user.click(editButtons[0]);

    expect(scrollToSpy).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', {
        level: 2,
        name: 'Editar material / insumo',
      }),
    ).toBeInTheDocument();

    const modalNameInput = within(dialog).getByLabelText('Nome do material');
    expect(modalNameInput).toHaveValue('PEBD Virgem');
    expect(within(dialog).getByLabelText('Categoria')).toHaveValue('Matéria-prima');
    expect(within(dialog).getByLabelText('Unidade')).toHaveValue('kg');
    expect(within(dialog).getByLabelText('Estoque mínimo')).toHaveValue(50);
    expect(within(dialog).getByLabelText('Fornecedor principal')).toHaveValue('Braskem');

    await user.clear(modalNameInput);
    await user.type(modalNameInput, 'PEBD Premium');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    expect(updateMutateAsync).toHaveBeenCalledTimes(1);
    expect(updateMutateAsync).toHaveBeenCalledWith({
      id: 'mat-1',
      data: {
        name: 'PEBD Premium',
        category: 'Matéria-prima',
        minStock: 50,
        supplier: 'Braskem',
      },
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalledWith('Material atualizado com sucesso!');

    scrollToSpy.mockRestore();
  });

  it('keeps MaterialEditModal open with error message and user input intact when update fails', async () => {
    const user = userEvent.setup();
    updateMutateAsync.mockRejectedValue(
      new ApiClientError(409, 'Unit locked', 'MATERIAL_UNIT_LOCKED'),
    );

    render(<MaterialsPage />);

    const editButtons = screen.getAllByRole('button', { name: 'Editar' });
    await user.click(editButtons[0]);

    const dialog = screen.getByRole('dialog');
    const modalNameInput = within(dialog).getByLabelText('Nome do material');
    await user.clear(modalNameInput);
    await user.type(modalNameInput, 'PEBD Alterado');
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }));

    const openDialog = screen.getByRole('dialog');
    expect(within(openDialog).getByRole('alert')).toHaveTextContent(
      'Não é possível alterar a unidade pois este material já possui movimentações registradas.',
    );
    expect(within(openDialog).getByLabelText('Nome do material')).toHaveValue(
      'PEBD Alterado',
    );
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });

  it('opens ConfirmModal instead of window.confirm on delete, confirms removal, closes modal, and shows toast', async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, 'confirm').mockImplementation(() => true);
    removeMutateAsync.mockResolvedValue({ deleted: true, id: 'mat-1' });

    render(<MaterialsPage />);

    const deleteButtons = screen.getAllByRole('button', { name: 'Excluir' });
    await user.click(deleteButtons[0]);

    expect(confirmSpy).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { level: 2, name: 'Excluir material' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('PEBD Virgem')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }));

    expect(removeMutateAsync).toHaveBeenCalledTimes(1);
    expect(removeMutateAsync).toHaveBeenCalledWith('mat-1');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalledWith(
      'Material "PEBD Virgem" excluído com sucesso!',
    );

    confirmSpy.mockRestore();
  });

  it('shows translated MATERIAL_HAS_MOVEMENTS error inside ConfirmModal and stays open until cancelled', async () => {
    const user = userEvent.setup();
    removeMutateAsync.mockRejectedValue(
      new ApiClientError(409, 'Material has movements', 'MATERIAL_HAS_MOVEMENTS'),
    );

    render(<MaterialsPage />);

    const deleteButtons = screen.getAllByRole('button', { name: 'Excluir' });
    await user.click(deleteButtons[1]);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Pigmento Azul')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }));

    expect(removeMutateAsync).toHaveBeenCalledWith('mat-2');
    const openDialog = screen.getByRole('dialog');
    expect(within(openDialog).getByRole('alert')).toHaveTextContent(
      'Não é possível excluir este material pois já existem movimentações vinculadas.',
    );

    await user.click(within(openDialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(mockToastSuccess).not.toHaveBeenCalled();
  });
});
