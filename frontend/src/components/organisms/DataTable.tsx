'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  parseSortSpec,
  sortRows,
  toggleSortState,
  type SortState,
} from '@/lib/sorting';
import { EmptyTableState } from '../molecules/EmptyTableState';
import {
  MobileSortSelect,
  type MobileSortOption,
} from '../molecules/MobileSortSelect';
import { SortableHeader } from '../molecules/SortableHeader';

export interface DataTableColumn<T> {
  key: string;
  label: string;
  dataLabel?: string;
  render: (row: T) => ReactNode;
  sortAccessor?: (row: T) => string | number | null | undefined;
  isCardTitle?: boolean;
  alignRight?: boolean;
  isAction?: boolean;
  className?: string;
}

export interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  rowKey: (row: T, index: number) => string;
  initialSort?: SortState | null;
  sort?: SortState | null;
  onSortChange?: (next: SortState | null) => void;
  mobileSortOptions?: readonly MobileSortOption[];
  emptyMessage?: string;
  hasFilters?: boolean;
  onClearFilters?: () => void;
  footer?: ReactNode;
  className?: string;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  initialSort = null,
  sort,
  onSortChange,
  mobileSortOptions,
  emptyMessage,
  hasFilters = false,
  onClearFilters,
  footer,
  className,
}: DataTableProps<T>) {
  const [internalSort, setInternalSort] = useState<SortState | null>(
    initialSort,
  );
  const isControlled = sort !== undefined;
  const activeSort = isControlled ? sort : internalSort;

  const updateSort = (next: SortState | null) => {
    if (!isControlled) {
      setInternalSort(next);
    }
    onSortChange?.(next);
  };

  const accessors = useMemo(() => {
    const map: Record<string, (row: T) => string | number | null | undefined> =
      {};
    for (const column of columns) {
      if (column.sortAccessor) {
        map[column.key] = column.sortAccessor;
      }
    }
    return map;
  }, [columns]);

  const sortedRows = useMemo(
    () => sortRows(rows, activeSort, accessors),
    [rows, activeSort, accessors],
  );

  const computedMobileOptions = useMemo<MobileSortOption[]>(() => {
    if (mobileSortOptions) {
      return [...mobileSortOptions];
    }
    const sortableColumns = columns.filter((col) => Boolean(col.sortAccessor));
    if (sortableColumns.length === 0) {
      return [];
    }
    const generated: MobileSortOption[] = [{ value: '', label: 'Padrão' }];
    for (const col of sortableColumns) {
      generated.push({ value: `${col.key}:1`, label: `${col.label} (A–Z / ↑)` });
      generated.push({ value: `${col.key}:-1`, label: `${col.label} (Z–A / ↓)` });
    }
    return generated;
  }, [columns, mobileSortOptions]);

  const currentSortSpec = activeSort ? `${activeSort.key}:${activeSort.dir}` : '';
  const wrapperClasses = ['card', 'tw', 'tw-cards', className]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {computedMobileOptions.length > 0 ? (
        <MobileSortSelect
          options={computedMobileOptions}
          value={currentSortSpec}
          onChange={(spec) => updateSort(parseSortSpec(spec))}
        />
      ) : null}
      <div className={wrapperClasses}>
        <table>
          <thead>
            <tr>
              {columns.map((column) =>
                column.sortAccessor ? (
                  <SortableHeader
                    key={column.key}
                    label={column.label}
                    sortKey={column.key}
                    currentSort={activeSort}
                    onToggle={(key) =>
                      updateSort(toggleSortState(activeSort, key))
                    }
                    alignRight={column.alignRight}
                  />
                ) : (
                  <th
                    key={column.key}
                    scope="col"
                    className={
                      [
                        column.alignRight ? 'r' : null,
                        column.isAction ? 'act' : null,
                      ]
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                  >
                    {column.label}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {sortedRows.length === 0 ? (
              <EmptyTableState
                colSpan={columns.length}
                message={emptyMessage}
                hasFilters={hasFilters}
                onClearFilters={onClearFilters}
              />
            ) : (
              sortedRows.map((row, index) => (
                <tr key={rowKey(row, index)}>
                  {columns.map((column) => {
                    const tdClasses = [
                      column.isCardTitle ? 'card-title' : null,
                      column.alignRight ? 'r' : null,
                      column.isAction ? 'act' : null,
                      column.className,
                    ]
                      .filter(Boolean)
                      .join(' ');

                    return (
                      <td
                        key={column.key}
                        className={tdClasses || undefined}
                        data-label={
                          column.isAction
                            ? undefined
                            : (column.dataLabel ?? column.label)
                        }
                      >
                        {column.render(row)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
          {footer ? <tfoot>{footer}</tfoot> : null}
        </table>
      </div>
    </>
  );
}
