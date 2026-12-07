import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { FinishedStockItemDto, ProductDto } from '@/types/contracts';
import { ProductionForm } from './ProductionForm';
import { SaleForm } from './SaleForm';

const sampleProducts: ProductDto[] = [
  {
    id: 'prod-1',
    name: 'Sacola 40x50',
    unit: 'pct',
    defaultGoal: 150,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'prod-2',
    name: 'Bobina PEBD',
    unit: 'kg',
    defaultGoal: 200,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];

describe('ProductionForm', () => {
  it('auto-fills unit and default goal when selecting a catalog product and updates preview', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <ProductionForm
        products={sampleProducts}
        productSuggestions={['Sacola 40x50', 'Bobina PEBD']}
        areaSuggestions={['Extrusão 01']}
        onSubmit={onSubmit}
      />,
    );

    const productInput = screen.getByLabelText('Produto');
    const unitInput = screen.getByLabelText('Unidade') as HTMLInputElement;
    const goalInput = screen.getByLabelText('Meta (opcional)') as HTMLInputElement;
    const qtyInput = screen.getByLabelText('Quantidade produzida');

    await user.type(productInput, 'Bobina PEBD');

    expect(unitInput.value).toBe('kg');
    expect(goalInput.value).toBe('200');

    await user.type(qtyInput, '220');
    expect(screen.getByText(/Atingimento da meta:/)).toHaveTextContent('110%');
    expect(screen.getByText(/\+20 kg/)).toBeInTheDocument();
  });

  it('preserves manually entered goal when switching catalog product', async () => {
    const user = userEvent.setup();

    render(
      <ProductionForm
        products={sampleProducts}
        productSuggestions={['Sacola 40x50', 'Bobina PEBD']}
        areaSuggestions={[]}
        onSubmit={vi.fn()}
      />,
    );

    const productInput = screen.getByLabelText('Produto');
    const goalInput = screen.getByLabelText('Meta (opcional)') as HTMLInputElement;

    await user.type(goalInput, '300');
    await user.type(productInput, 'Sacola 40x50');

    expect(goalInput.value).toBe('300');
  });

  it('validates product and positive quantity before submitting normalized payload', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <ProductionForm
        products={sampleProducts}
        productSuggestions={['Sacola 40x50']}
        areaSuggestions={['Extrusão 01']}
        onSubmit={onSubmit}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Registrar produção' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Informe o produto e uma quantidade produzida maior que zero.',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Produto'), 'Sacola 40x50');
    await user.type(screen.getByLabelText('Quantidade produzida'), '160');
    await user.click(screen.getByRole('button', { name: 'Registrar produção' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        line: 'Linha 1',
        productId: 'prod-1',
        productName: 'Sacola 40x50',
        unit: 'pct',
        area: 'Produção',
        quantity: 160,
        goal: 150,
      }),
    );
  });
});

const sampleFinishedStock: FinishedStockItemDto[] = [
  {
    productName: 'Sacola 40x50',
    unit: 'pct',
    producedQuantity: 160,
    soldQuantity: 0,
    stockQuantity: 160,
    status: 'AVAILABLE',
  },
];

describe('SaleForm', () => {
  it('auto-fills unit, shows finished stock preview, and disables dueDate when Recebido', async () => {
    const user = userEvent.setup();

    render(
      <SaleForm
        products={sampleProducts}
        productSuggestions={['Sacola 40x50']}
        customerSuggestions={['Mercado Central']}
        finishedStock={sampleFinishedStock}
        onSubmit={vi.fn()}
      />,
    );

    const dueInput = screen.getByLabelText(
      'Vencimento (se a receber)',
    ) as HTMLInputElement;
    expect(dueInput).toBeDisabled();

    await user.selectOptions(screen.getByLabelText('Situação'), '0');
    expect(dueInput).not.toBeDisabled();

    await user.type(dueInput, '2026-12-25');
    expect(dueInput.value).toBe('2026-12-25');

    await user.selectOptions(screen.getByLabelText('Situação'), '1');
    expect(dueInput).toBeDisabled();
    expect(dueInput.value).toBe('');

    await user.type(screen.getByLabelText('Produto'), 'Sacola 40x50');
    await user.type(screen.getByLabelText('Quantidade'), '60');
    await user.type(screen.getByLabelText('Preço unitário (R$)'), '15');
    await user.clear(screen.getByLabelText('Desconto (R$)'));
    await user.type(screen.getByLabelText('Desconto (R$)'), '50');

    expect(screen.getByText(/Total da venda:/)).toHaveTextContent('R$ 850,00');
    expect(screen.getByText(/Saldo acabado:/)).toHaveTextContent('160 pct');
  });

  it('blocks submission when discount exceeds gross total and submits valid sale', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <SaleForm
        products={sampleProducts}
        productSuggestions={['Sacola 40x50']}
        customerSuggestions={['Mercado Central']}
        finishedStock={sampleFinishedStock}
        onSubmit={onSubmit}
      />,
    );

    await user.type(screen.getByLabelText('Produto'), 'Sacola 40x50');
    await user.type(screen.getByLabelText('Quantidade'), '10');
    await user.type(screen.getByLabelText('Preço unitário (R$)'), '10');
    await user.clear(screen.getByLabelText('Desconto (R$)'));
    await user.type(screen.getByLabelText('Desconto (R$)'), '150');

    await user.click(screen.getByRole('button', { name: 'Registrar venda' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'O desconto não pode ser maior que o valor bruto da venda.',
    );
    expect(onSubmit).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText('Desconto (R$)'));
    await user.type(screen.getByLabelText('Desconto (R$)'), '20');
    await user.selectOptions(screen.getByLabelText('Situação'), '0');
    await user.type(
      screen.getByLabelText('Vencimento (se a receber)'),
      '2026-12-20',
    );
    await user.click(screen.getByRole('button', { name: 'Registrar venda' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'prod-1',
        productName: 'Sacola 40x50',
        unit: 'pct',
        quantity: 10,
        unitPrice: 10,
        discount: 20,
        isPaid: false,
        dueDate: '2026-12-20',
      }),
    );
  });
});
