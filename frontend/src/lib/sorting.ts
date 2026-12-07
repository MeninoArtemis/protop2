export interface SortState {
  key: string;
  dir: 1 | -1;
}

export function toggleSortState(
  current: SortState | null | undefined,
  key: string,
): SortState {
  if (current && current.key === key) {
    return { key, dir: current.dir === 1 ? -1 : 1 };
  }
  return { key, dir: 1 };
}

export function parseSortSpec(spec: string | null | undefined): SortState | null {
  if (!spec) return null;
  const [key, rawDir] = spec.split(':');
  if (!key) return null;
  const dir: 1 | -1 = Number(rawDir) === -1 ? -1 : 1;
  return { key, dir };
}

export function sortRows<T>(
  list: readonly T[],
  sort: SortState | null | undefined,
  accessors: Record<string, (row: T) => string | number | null | undefined>,
): T[] {
  if (!sort || !accessors[sort.key]) {
    return [...list];
  }

  const get = accessors[sort.key];
  const dir = sort.dir;

  return [...list].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    if (typeof va === 'number' && typeof vb === 'number') {
      return (va - vb) * dir;
    }
    return (
      String(va ?? '').localeCompare(String(vb ?? ''), 'pt-BR', {
        numeric: true,
        sensitivity: 'base',
      }) * dir
    );
  });
}
