import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { MATERIAL_UNITS } from '@/lib/constants';
import type {
  MaterialConsumptionItem,
  MaterialEntryItem,
  MaterialItem,
  MaterialLossItem,
} from '@/types/contracts';
import { ConsumptionForm } from './ConsumptionForm';
import { EntryForm } from './EntryForm';
import { LossForm } from './LossForm';
import { MaterialEditModal } from './MaterialEditModal';
import { MaterialForm } from './MaterialForm';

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

const sampleMaterials: MaterialItem[] = [
  {
    id: 'mat-1',
    name: 'PEBD Virgem',
    category: 'Matéria-prima',
    unit: 'kg',
    minStock: 100,
    supplier: 'Braskem',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    boughtQuantity: 500,
    boughtCost: 4000,
    usedQuantity: 100,
    lostQuantity: 20,
    stock: 380,
    averageCost: 8,
    stockValue: 3040,
    isLowStock: false,
  },
  {
    id: 'mat-2',
    name: 'Pigmento Azul',
    category: 'Aditivos e Pigmentos',
    unit: 'un',
    minStock: 10,
    supplier: 'ColorMaster',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    boughtQuantity: 30,
    boughtCost: 600,
    usedQuantity: 25,
    lostQuantity: 0,
    stock: 5,
    averageCost: 20,
    stockValue: 100,
    isLowStock: true,
  },
];

describe('EntryForm', () => {
  it('pre-fills default supplier when switching material in creation mode', async () => {
    const user = userEvent.setup();
    render(<EntryForm materials={sampleMaterials} onSubmit={vi.fn()} />);

    const materialSelect = screen.getByLabelText('Material');
    const supplierInput = screen.getByLabelText('Fornecedor') as HTMLInputElement;

    expect(supplierInput.value).toBe('Braskem');

    await user.selectOptions(materialSelect, 'mat-2');
    expect(supplierInput.value).toBe('ColorMaster');
  });

  it('updates FormPreviewBox in real time as quantity, unit cost, and extra cost change', async () => {
    const user = userEvent.setup();
    render(<EntryForm materials={sampleMaterials} onSubmit={vi.fn()} />);

    const qtyInput = screen.getByLabelText('Quantidade');
    const unitCostInput = screen.getByLabelText('Valor unitário (R$)');
    const extraCostInput = screen.getByLabelText('Frete / extras (R$)');

    await user.type(qtyInput, '10');
    await user.type(unitCostInput, '12.5');
    await user.clear(extraCostInput);
    await user.type(extraCostInput, '25');

    const preview = screen.getByRole('status');
    expect(preview).toHaveTextContent('Total da compra:');
    expect(preview).toHaveTextContent('R$ 150,00');
    expect(preview).toHaveTextContent('Custo efetivo unitário:');
    expect(preview).toHaveTextContent('R$ 15,00/kg');
  });

  it('disables and clears Vencimento when Pago? changes to Sim', async () => {
    const user = userEvent.setup();
    render(<EntryForm materials={sampleMaterials} onSubmit={vi.fn()} />);

    const paidSelect = screen.getByLabelText('Pago?');
    const dueInput = screen.getByLabelText('Vencimento') as HTMLInputElement;

    // Default is Pago? = Sim -> Vencimento disabled and empty
    expect(paidSelect).toHaveValue('1');
    expect(dueInput).toBeDisabled();
    expect(dueInput.value).toBe('');

    // Switch to Não -> Vencimento enabled and editable
    await user.selectOptions(paidSelect, '0');
    expect(dueInput).not.toBeDisabled();
    await user.type(dueInput, '2026-12-20');
    expect(dueInput.value).toBe('2026-12-20');

    // Switch back to Sim -> Vencimento cleared and disabled
    await user.selectOptions(paidSelect, '1');
    expect(dueInput).toBeDisabled();
    expect(dueInput.value).toBe('');
  });

  it('validates quantity > 0 and submits normalized payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EntryForm materials={sampleMaterials} onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Registrar entrada' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Selecione um material e informe quantidade maior que zero.',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Quantidade'), '50');
    await user.type(screen.getByLabelText('Valor unitário (R$)'), '9.5');
    await user.selectOptions(screen.getByLabelText('Pago?'), '0');
    await user.type(screen.getByLabelText('Vencimento'), '2026-12-30');
    await user.click(screen.getByRole('button', { name: 'Registrar entrada' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        materialId: 'mat-1',
        quantity: 50,
        unitCost: 9.5,
        extraCost: 0,
        supplier: 'Braskem',
        isPaid: false,
        dueDate: '2026-12-30',
      }),
    );
  });

  it('rejects negative unitCost or extraCost with inline alert and clamps preview to non-negative', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EntryForm materials={sampleMaterials} onSubmit={onSubmit} />);

    await user.type(screen.getByLabelText('Quantidade'), '10');
    await user.type(screen.getByLabelText('Valor unitário (R$)'), '-5');

    const preview = screen.getByRole('status');
    expect(preview).toHaveTextContent('R$ 0,00');

    await user.click(screen.getByRole('button', { name: 'Registrar entrada' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Custo unitário e frete/despesa não podem ser negativos.',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Valor unitário (R$)'));
    await user.type(screen.getByLabelText('Valor unitário (R$)'), '10');
    await user.clear(screen.getByLabelText('Frete / extras (R$)'));
    await user.type(screen.getByLabelText('Frete / extras (R$)'), '-2');

    await user.click(screen.getByRole('button', { name: 'Registrar entrada' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Custo unitário e frete/despesa não podem ser negativos.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('populates fields in edit mode, preserves supplier when changing material, and calls onCancelEdit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onCancelEdit = vi.fn();
    const editingEntry: MaterialEntryItem = {
      id: 'entry-1',
      date: '2026-11-15',
      materialId: 'mat-1',
      materialName: 'PEBD Virgem',
      materialUnit: 'kg',
      quantity: 25,
      unitCost: 8.5,
      extraCost: 15,
      totalAmount: 227.5,
      supplier: 'Fornecedor Personalizado',
      isPaid: false,
      dueDate: '2026-12-01',
      createdById: 'user-1',
      createdAt: '2026-11-15T00:00:00.000Z',
      updatedAt: '2026-11-15T00:00:00.000Z',
    };

    render(
      <EntryForm
        materials={sampleMaterials}
        editingEntry={editingEntry}
        onSubmit={onSubmit}
        onCancelEdit={onCancelEdit}
      />,
    );

    expect(
      screen.getByText('Editar entrada / compra de material'),
    ).toBeInTheDocument();
    expect((screen.getByLabelText('Fornecedor') as HTMLInputElement).value).toBe(
      'Fornecedor Personalizado',
    );
    expect((screen.getByLabelText('Quantidade') as HTMLInputElement).value).toBe(
      '25',
    );
    expect((screen.getByLabelText('Vencimento') as HTMLInputElement).value).toBe(
      '2026-12-01',
    );

    // Changing material in edit mode preserves existing supplier
    await user.selectOptions(screen.getByLabelText('Material'), 'mat-2');
    expect((screen.getByLabelText('Fornecedor') as HTMLInputElement).value).toBe(
      'Fornecedor Personalizado',
    );

    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-11-15',
        materialId: 'mat-2',
        quantity: 25,
        unitCost: 8.5,
        extraCost: 15,
        supplier: 'Fornecedor Personalizado',
        isPaid: false,
        dueDate: '2026-12-01',
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
  });
});

describe('MaterialForm', () => {
  it('renders unit select with all 13 MATERIAL_UNITS defaulting to kg and validates name and minStock', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<MaterialForm onSubmit={onSubmit} />);

    const unitSelect = screen.getByLabelText('Unidade') as HTMLSelectElement;
    expect(unitSelect.tagName).toBe('SELECT');
    expect(unitSelect.value).toBe('kg');
    const optionValues = Array.from(unitSelect.options).map((opt) => opt.value);
    expect(optionValues).toEqual(MATERIAL_UNITS.map((u) => u.value));
    expect(optionValues).toHaveLength(13);

    expect((screen.getByLabelText('Estoque mínimo') as HTMLInputElement).value).toBe(
      '0',
    );

    await user.click(screen.getByRole('button', { name: 'Salvar material' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Informe o nome do material.',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Nome do material'), 'PEAD');
    await user.clear(screen.getByLabelText('Estoque mínimo'));
    await user.type(screen.getByLabelText('Estoque mínimo'), '-5');
    await user.click(screen.getByRole('button', { name: 'Salvar material' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Estoque mínimo não pode ser negativo.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits create payload with selected unit and resets fields after success', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<MaterialForm onSubmit={onSubmit} />);

    const unitSelect = screen.getByLabelText('Unidade') as HTMLSelectElement;
    await user.type(screen.getByLabelText('Nome do material'), 'PEAD Reciclado');
    await user.type(screen.getByLabelText('Categoria'), 'Matéria-prima');
    await user.selectOptions(unitSelect, 'fardo');
    await user.clear(screen.getByLabelText('Estoque mínimo'));
    await user.type(screen.getByLabelText('Estoque mínimo'), '250');
    await user.type(screen.getByLabelText('Fornecedor principal'), 'PoliSul');
    await user.click(screen.getByRole('button', { name: 'Salvar material' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'PEAD Reciclado',
      category: 'Matéria-prima',
      unit: 'fardo',
      minStock: 250,
      supplier: 'PoliSul',
    });

    // Fields reset after successful submit
    expect((screen.getByLabelText('Nome do material') as HTMLInputElement).value).toBe('');
    expect(unitSelect.value).toBe('kg');
    expect((screen.getByLabelText('Estoque mínimo') as HTMLInputElement).value).toBe('0');
  });
});

describe('MaterialEditModal', () => {
  const unlockedMaterial: MaterialItem = {
    id: 'mat-free',
    name: 'Filme Stretch',
    category: 'Embalagem',
    unit: 'rolo',
    minStock: 15,
    supplier: 'PackSul',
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
  };

  it('opens with current attributes and submits updated payload including changed unit when unlocked', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    const { rerender } = render(
      <MaterialEditModal
        material={null}
        onSubmit={onSubmit}
        onClose={onClose}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <MaterialEditModal
        material={unlockedMaterial}
        onSubmit={onSubmit}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Editar material / insumo' })).toBeInTheDocument();
    expect((screen.getByLabelText('Nome do material') as HTMLInputElement).value).toBe('Filme Stretch');
    expect((screen.getByLabelText('Categoria') as HTMLInputElement).value).toBe('Embalagem');
    const unitSelect = screen.getByLabelText('Unidade') as HTMLSelectElement;
    expect(unitSelect.value).toBe('rolo');
    expect(unitSelect).not.toBeDisabled();
    expect((screen.getByLabelText('Estoque mínimo') as HTMLInputElement).value).toBe('15');
    expect((screen.getByLabelText('Fornecedor principal') as HTMLInputElement).value).toBe('PackSul');

    await user.clear(screen.getByLabelText('Nome do material'));
    await user.type(screen.getByLabelText('Nome do material'), 'Filme Stretch 500mm');
    await user.selectOptions(unitSelect, 'bobina');
    await user.clear(screen.getByLabelText('Estoque mínimo'));
    await user.type(screen.getByLabelText('Estoque mínimo'), '20');

    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('mat-free', {
      name: 'Filme Stretch 500mm',
      category: 'Embalagem',
      unit: 'bobina',
      minStock: 20,
      supplier: 'PackSul',
    });

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('disables unit select, shows hint, and omits unit from payload when material has movements', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const lockedMaterial: MaterialItem = {
      ...sampleMaterials[0],
      hasMovements: true,
    };

    render(
      <MaterialEditModal
        material={lockedMaterial}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    const unitSelect = screen.getByLabelText('Unidade') as HTMLSelectElement;
    expect(unitSelect).toBeDisabled();
    expect(
      screen.getByText('Unidade bloqueada pois o material já possui movimentações.'),
    ).toBeInTheDocument();

    await user.clear(screen.getByLabelText('Nome do material'));
    await user.type(screen.getByLabelText('Nome do material'), 'PEBD Virgem Premium');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [submittedId, submittedPayload] = onSubmit.mock.calls[0];
    expect(submittedId).toBe('mat-1');
    expect(submittedPayload).toEqual({
      name: 'PEBD Virgem Premium',
      category: 'Matéria-prima',
      minStock: 100,
      supplier: 'Braskem',
    });
    expect(submittedPayload).not.toHaveProperty('unit');
  });

  it('locks unit when movement quantities are positive even if hasMovements flag is omitted', () => {
    render(
      <MaterialEditModal
        material={sampleMaterials[1]}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Unidade')).toBeDisabled();
    expect(
      screen.getByText('Unidade bloqueada pois o material já possui movimentações.'),
    ).toBeInTheDocument();
  });

  it('supports legacy unit outside MATERIAL_UNITS and omits unit from payload when unchanged', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const legacyMaterial: MaterialItem = {
      ...unlockedMaterial,
      id: 'mat-legacy',
      name: 'Aditivo Especial',
      unit: 'barril',
    };

    render(
      <MaterialEditModal
        material={legacyMaterial}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    const unitSelect = screen.getByLabelText('Unidade') as HTMLSelectElement;
    expect(unitSelect.value).toBe('barril');
    const optionValues = Array.from(unitSelect.options).map((opt) => opt.value);
    expect(optionValues).toContain('barril');

    await user.clear(screen.getByLabelText('Fornecedor principal'));
    await user.type(screen.getByLabelText('Fornecedor principal'), 'QuimicaBR');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [submittedId, submittedPayload] = onSubmit.mock.calls[0];
    expect(submittedId).toBe('mat-legacy');
    expect(submittedPayload).toEqual({
      name: 'Aditivo Especial',
      category: 'Embalagem',
      minStock: 15,
      supplier: 'QuimicaBR',
    });
    expect(submittedPayload).not.toHaveProperty('unit');
  });

  it('validates non-empty name and non-negative minStock before submitting', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <MaterialEditModal
        material={unlockedMaterial}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    await user.clear(screen.getByLabelText('Nome do material'));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Informe o nome do material.');
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Nome do material'), 'Filme Stretch');
    await user.clear(screen.getByLabelText('Estoque mínimo'));
    await user.type(screen.getByLabelText('Estoque mínimo'), '-10');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Estoque mínimo não pode ser negativo.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('ConsumptionForm', () => {
  it('shows live preview with negative remaining stock highlighted and blocks submission when quantity exceeds available stock', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ConsumptionForm
        materials={sampleMaterials}
        areas={['Extrusão 01', 'Corte e Solda']}
        onSubmit={onSubmit}
      />,
    );

    const qtyInput = screen.getByLabelText('Quantidade consumida');
    await user.type(qtyInput, '400');

    const preview = screen.getByRole('status');
    expect(preview).toHaveTextContent('Custo médio:');
    expect(preview).toHaveTextContent('R$ 8,00/kg');
    expect(preview).toHaveTextContent('Custo estimado:');
    expect(preview).toHaveTextContent('R$ 3.200,00');
    expect(preview).toHaveTextContent('Saldo restante:');
    expect(preview).toHaveTextContent('-20 kg');
    const remainingEl = preview.querySelector('strong');
    expect(remainingEl).toHaveClass('neg');

    await user.click(screen.getByRole('button', { name: 'Registrar consumo' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saldo insuficiente no estoque (disponível: 380).',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits normalized consumption payload with default area when blank and renders areas datalist', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const { container } = render(
      <ConsumptionForm
        materials={sampleMaterials}
        areas={['Extrusão 01', 'Corte e Solda']}
        onSubmit={onSubmit}
      />,
    );

    const options = Array.from(container.querySelectorAll('datalist option')).map(
      (opt) => opt.getAttribute('value'),
    );
    expect(options).toEqual(['Extrusão 01', 'Corte e Solda']);

    await user.type(screen.getByLabelText('Quantidade consumida'), '50');
    await user.click(screen.getByRole('button', { name: 'Registrar consumo' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        materialId: 'mat-1',
        quantity: 50,
        area: 'Produção',
      }),
    );
  });

  it('restores editingConsumption.quantity with decimal precision in edit mode, submits updates, and calls onCancelEdit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onCancelEdit = vi.fn();
    const decimalMaterials: MaterialItem[] = [
      {
        ...sampleMaterials[0],
        stock: 0.7,
        averageCost: 10,
      },
    ];
    const editingConsumption: MaterialConsumptionItem = {
      id: 'cons-1',
      date: '2026-11-20',
      materialId: 'mat-1',
      materialName: 'PEBD Virgem',
      materialUnit: 'kg',
      quantity: 0.1,
      area: 'Extrusão 01',
      totalCost: 1,
      createdById: 'user-1',
      createdAt: '2026-11-20T00:00:00.000Z',
      updatedAt: '2026-11-20T00:00:00.000Z',
    };

    render(
      <ConsumptionForm
        materials={decimalMaterials}
        areas={['Extrusão 01']}
        editingConsumption={editingConsumption}
        onSubmit={onSubmit}
        onCancelEdit={onCancelEdit}
      />,
    );

    expect(screen.getByText('Editar consumo de material')).toBeInTheDocument();
    const qtyInput = screen.getByLabelText('Quantidade consumida');
    await user.clear(qtyInput);
    await user.type(qtyInput, '0.8');

    const preview = screen.getByRole('status');
    expect(preview).toHaveTextContent('Saldo restante: 0 kg');
    expect(preview.querySelector('strong')).toHaveClass('pos');

    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-11-20',
        materialId: 'mat-1',
        quantity: 0.8,
        area: 'Extrusão 01',
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
  });
});

describe('LossForm', () => {
  it('switches preview label and tone between RECYCLABLE and DEFINITIVE loss kinds', async () => {
    const user = userEvent.setup();
    render(
      <LossForm
        materials={sampleMaterials}
        areas={['Extrusão 01']}
        onSubmit={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText('Quantidade'), '10');

    const preview = screen.getByRole('status');
    expect(preview).toHaveTextContent('Custo médio do material:');
    expect(preview).toHaveTextContent('R$ 8,00/kg');
    expect(preview).toHaveTextContent('Valor em apara reaproveitável:');
    expect(preview).toHaveTextContent('R$ 80,00');
    expect(preview.querySelector('b')).toHaveClass('warn');

    await user.selectOptions(screen.getByLabelText('Tipo'), 'DEFINITIVE');

    expect(preview).toHaveTextContent('Prejuízo estimado (perda definitiva):');
    expect(preview).toHaveTextContent('R$ 80,00');
    expect(preview.querySelector('b')).toHaveClass('neg');
  });

  it('blocks loss submission when quantity exceeds stock and submits normalized payload otherwise', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <LossForm
        materials={sampleMaterials}
        areas={['Extrusão 01']}
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText('Quantidade'), '500');
    await user.click(screen.getByRole('button', { name: 'Registrar perda' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Saldo insuficiente no estoque (disponível: 380).',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Quantidade'));
    await user.type(screen.getByLabelText('Quantidade'), '5');
    await user.type(screen.getByLabelText('Setor / Linha'), 'Extrusão 01');
    await user.type(screen.getByLabelText('Motivo'), 'Apara de borda');
    await user.click(screen.getByRole('button', { name: 'Registrar perda' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        materialId: 'mat-1',
        quantity: 5,
        kind: 'RECYCLABLE',
        area: 'Extrusão 01',
        reason: 'Apara de borda',
      }),
    );
  });

  it('restores editingLoss.quantity into available stock in edit mode, submits updates, and calls onCancelEdit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onCancelEdit = vi.fn();
    const editingLoss: MaterialLossItem = {
      id: 'loss-1',
      date: '2026-11-22',
      materialId: 'mat-2',
      materialName: 'Pigmento Azul',
      materialUnit: 'un',
      quantity: 10,
      area: 'Extrusão 01',
      kind: 'DEFINITIVE',
      reason: 'Contaminação',
      totalCost: 200,
      createdById: 'user-1',
      createdAt: '2026-11-22T00:00:00.000Z',
      updatedAt: '2026-11-22T00:00:00.000Z',
    };

    render(
      <LossForm
        materials={sampleMaterials}
        areas={['Extrusão 01']}
        editingLoss={editingLoss}
        onSubmit={onSubmit}
        onCancelEdit={onCancelEdit}
      />,
    );

    expect(
      screen.getByText('Editar aparas / perda de material'),
    ).toBeInTheDocument();
    // mat-2 has stock 5 + restored 10 = 15 available
    const qtyInput = screen.getByLabelText('Quantidade');
    await user.clear(qtyInput);
    await user.type(qtyInput, '15');

    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-11-22',
        materialId: 'mat-2',
        quantity: 15,
        kind: 'DEFINITIVE',
        area: 'Extrusão 01',
        reason: 'Contaminação',
      }),
    );

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
  });
});
