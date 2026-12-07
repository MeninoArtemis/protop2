import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RankingCard } from './RankingCard';

describe('RankingCard', () => {
  it('sorts descending, truncates to top 6, and renders proportional BarTrack widths', () => {
    const items = [
      { label: 'Item 1', value: 100 },
      { label: 'Item 2', value: 500 },
      { label: 'Item 3', value: 250 },
      { label: 'Item 4', value: 50 },
      { label: 'Item 5', value: 400 },
      { label: 'Item 6', value: 300 },
      { label: 'Item 7', value: 10 },
    ];

    const { container } = render(
      <RankingCard title="Top Despesas" items={items} />,
    );

    expect(screen.getByRole('heading', { name: 'Top Despesas' })).toBeInTheDocument();

    const rows = container.querySelectorAll('.br');
    expect(rows).toHaveLength(6);

    const labels = Array.from(rows).map((row) => row.querySelector('span')?.textContent);
    expect(labels).toEqual(['Item 2', 'Item 5', 'Item 6', 'Item 3', 'Item 1', 'Item 4']);
    expect(screen.queryByText('Item 7')).not.toBeInTheDocument();

    const fills = Array.from(rows).map((row) => row.querySelector('.br-track i'));
    expect(fills[0]).toHaveStyle({ width: '100%' });
    expect(fills[1]).toHaveStyle({ width: '80%' });
    expect(fills[3]).toHaveStyle({ width: '50%' });
    expect(fills[5]).toHaveStyle({ width: '10%' });
  });

  it('renders default empty message when items list is empty', () => {
    render(<RankingCard title="Top Vendas" items={[]} />);

    expect(screen.getByRole('heading', { name: 'Top Vendas' })).toBeInTheDocument();
    expect(screen.getByText('Sem dados no período.')).toBeInTheDocument();
  });
});
