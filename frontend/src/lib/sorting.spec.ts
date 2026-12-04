import { describe, expect, it } from 'vitest';
import { parseSortSpec, sortRows, toggleSortState } from './sorting';

describe('sorting', () => {
  describe('toggleSortState', () => {
    it('starts ascending when current sort is null or on a different key', () => {
      expect(toggleSortState(null, 'name')).toEqual({ key: 'name', dir: 1 });
      expect(toggleSortState({ key: 'stock', dir: -1 }, 'name')).toEqual({
        key: 'name',
        dir: 1,
      });
    });

    it('flips direction when toggling the same key', () => {
      expect(toggleSortState({ key: 'name', dir: 1 }, 'name')).toEqual({
        key: 'name',
        dir: -1,
      });
      expect(toggleSortState({ key: 'name', dir: -1 }, 'name')).toEqual({
        key: 'name',
        dir: 1,
      });
    });
  });

  describe('parseSortSpec', () => {
    it('parses key:dir specifications', () => {
      expect(parseSortSpec('name:1')).toEqual({ key: 'name', dir: 1 });
      expect(parseSortSpec('stock:-1')).toEqual({ key: 'stock', dir: -1 });
      expect(parseSortSpec('name')).toEqual({ key: 'name', dir: 1 });
    });

    it('returns null for empty or invalid specifications', () => {
      expect(parseSortSpec('')).toBeNull();
      expect(parseSortSpec(null)).toBeNull();
      expect(parseSortSpec(undefined)).toBeNull();
    });
  });

  describe('sortRows', () => {
    const rows = [
      { id: '1', name: 'Linha 10', stock: 50 },
      { id: '2', name: 'Linha 2', stock: 10 },
      { id: '3', name: 'Linha 1', stock: 100 },
    ];

    const accessors = {
      name: (row: (typeof rows)[number]) => row.name,
      stock: (row: (typeof rows)[number]) => row.stock,
    };

    it('sorts strings using natural pt-BR numeric collation without mutating original array', () => {
      const sorted = sortRows(rows, { key: 'name', dir: 1 }, accessors);
      expect(sorted.map((r) => r.name)).toEqual(['Linha 1', 'Linha 2', 'Linha 10']);
      expect(rows.map((r) => r.name)).toEqual(['Linha 10', 'Linha 2', 'Linha 1']);
    });

    it('sorts strings descending', () => {
      const sorted = sortRows(rows, { key: 'name', dir: -1 }, accessors);
      expect(sorted.map((r) => r.name)).toEqual(['Linha 10', 'Linha 2', 'Linha 1']);
    });

    it('sorts numeric values ascending and descending', () => {
      const asc = sortRows(rows, { key: 'stock', dir: 1 }, accessors);
      expect(asc.map((r) => r.stock)).toEqual([10, 50, 100]);

      const desc = sortRows(rows, { key: 'stock', dir: -1 }, accessors);
      expect(desc.map((r) => r.stock)).toEqual([100, 50, 10]);
    });

    it('returns shallow copy when sort is null or key is unknown', () => {
      const unchanged = sortRows(rows, null, accessors);
      expect(unchanged).toEqual(rows);
      expect(unchanged).not.toBe(rows);

      const unknownKey = sortRows(rows, { key: 'unknown', dir: 1 }, accessors);
      expect(unknownKey).toEqual(rows);
    });
  });
});
