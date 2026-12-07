'use client';

import type { SortState } from '@/lib/sorting';

export interface SortableHeaderProps {
  label: string;
  sortKey: string;
  currentSort: SortState | null | undefined;
  onToggle: (key: string) => void;
  alignRight?: boolean;
  className?: string;
}

export function SortableHeader({
  label,
  sortKey,
  currentSort,
  onToggle,
  alignRight = false,
  className,
}: SortableHeaderProps) {
  const active = currentSort?.key === sortKey;
  const ariaSort = active
    ? currentSort.dir === 1
      ? 'ascending'
      : 'descending'
    : 'none';
  const indicator = active ? (currentSort.dir === 1 ? '↑' : '↓') : '↕';

  const classes = [
    'sortable',
    alignRight ? 'r' : null,
    active ? 'sorted' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <th scope="col" className={classes} aria-sort={ariaSort}>
      <button
        type="button"
        className="sort-btn"
        onClick={() => onToggle(sortKey)}
      >
        <span>{label}</span>
        <span className="sort-ind" aria-hidden="true">
          {indicator}
        </span>
      </button>
    </th>
  );
}
