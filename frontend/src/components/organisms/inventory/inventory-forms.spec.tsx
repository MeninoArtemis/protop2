import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { MaterialItem } from '@/types/contracts';
import { ConsumptionForm } from './ConsumptionForm';
import { EntryForm } from './EntryForm';
import { LossForm } from './LossForm';
import { MaterialForm } from './MaterialForm';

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
});

describe('MaterialForm', () => {
  it('defaults unit to kg and minStock to 0, validates name, and submits create payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<MaterialForm onSubmit={onSubmit} />);

    expect((screen.getByLabelText('Unidade') as HTMLInputElement).value).toBe('kg');
    expect((screen.getByLabelText('Estoque mínimo') as HTMLInputElement).value).toBe(
      '0',
    );

    await user.click(screen.getByRole('button', { name: 'Salvar material' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Informe o nome do material.',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Nome do material'), 'PEAD Reciclado');
    await user.type(screen.getByLabelText('Categoria'), 'Matéria-prima');
    await user.clear(screen.getByLabelText('Estoque mínimo'));
    await user.type(screen.getByLabelText('Estoque mínimo'), '250');
    await user.type(screen.getByLabelText('Fornecedor principal'), 'PoliSul');
    await user.click(screen.getByRole('button', { name: 'Salvar material' }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: 'PEAD Reciclado',
      category: 'Matéria-prima',
      unit: 'kg',
      minStock: 250,
      supplier: 'PoliSul',
    });
  });

  it('populates fields in edit mode and invokes onCancelEdit', async () => {
    const user = userEvent.setup();
    const onCancelEdit = vi.fn();
    render(
      <MaterialForm
        editingMaterial={sampleMaterials[0]}
        onSubmit={vi.fn()}
        onCancelEdit={onCancelEdit}
      />,
    );

    expect(screen.getByText('Editar material / insumo')).toBeInTheDocument();
    expect(
      (screen.getByLabelText('Nome do material') as HTMLInputElement).value,
    ).toBe('PEBD Virgem');

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelEdit).toHaveBeenCalledTimes(1);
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
});
