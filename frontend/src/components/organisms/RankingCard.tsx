import { formatCurrency } from '@/lib/formatters';
import { BarTrack } from '../atoms/BarTrack';

export interface RankingItem {
  label: string;
  value: number;
  displayValue?: string;
}

export interface RankingCardProps {
  title: string;
  items: readonly RankingItem[];
  emptyMessage?: string;
  limit?: number;
  formatValue?: (value: number) => string;
  className?: string;
}

export function RankingCard({
  title,
  items,
  emptyMessage = 'Sem dados no período.',
  limit = 6,
  formatValue = formatCurrency,
  className,
}: RankingCardProps) {
  const classes = ['card', className].filter(Boolean).join(' ');
  const topItems = [...items]
    .sort((a, b) => b.value - a.value)
    .slice(0, Math.max(0, limit));

  const max = Math.max(...topItems.map((item) => Math.abs(item.value)), 1);

  return (
    <div className={classes}>
      <h2>{title}</h2>
      {topItems.length === 0 ? (
        <div className="empty">{emptyMessage}</div>
      ) : (
        topItems.map((item, index) => (
          <div className="br" key={`${item.label}-${index}`}>
            <span title={item.label}>{item.label}</span>
            <BarTrack percentage={(Math.abs(item.value) / max) * 100} />
            <b>{item.displayValue ?? formatValue(item.value)}</b>
          </div>
        ))
      )}
    </div>
  );
}
