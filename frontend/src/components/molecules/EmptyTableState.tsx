import { Button } from '../atoms/Button';

export interface EmptyTableStateProps {
  colSpan: number;
  message?: string;
  filteredMessage?: string;
  hasFilters?: boolean;
  onClearFilters?: () => void;
}

export function EmptyTableState({
  colSpan,
  message = 'Nenhum registro encontrado.',
  filteredMessage = 'Nenhum resultado para os filtros ativos.',
  hasFilters = false,
  onClearFilters,
}: EmptyTableStateProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="empty">
        {hasFilters ? (
          <>
            {filteredMessage}
            {onClearFilters ? (
              <>
                {' '}
                <Button variant="secondary" size="sm" onClick={onClearFilters}>
                  Limpar filtros
                </Button>
              </>
            ) : null}
          </>
        ) : (
          message
        )}
      </td>
    </tr>
  );
}
