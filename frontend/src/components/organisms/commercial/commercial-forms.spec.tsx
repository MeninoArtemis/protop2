import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ProductDto } from '@/types/contracts';
import { ProductionForm } from './ProductionForm';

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
