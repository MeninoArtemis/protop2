import { describe, expect, it } from 'vitest';
import {
  parseCashflowFilter,
  parseExpenseKindFilter,
} from './filter-params';

describe('finance filter-params', () => {
  describe('parseExpenseKindFilter', () => {
    it('accepts OPERATIONAL and INVESTMENT', () => {
      expect(parseExpenseKindFilter('OPERATIONAL')).toBe('OPERATIONAL');
      expect(parseExpenseKindFilter('INVESTMENT')).toBe('INVESTMENT');
    });

    it('falls back to ALL for missing or invalid values', () => {
      expect(parseExpenseKindFilter(null)).toBe('ALL');
      expect(parseExpenseKindFilter(undefined)).toBe('ALL');
      expect(parseExpenseKindFilter('')).toBe('ALL');
      expect(parseExpenseKindFilter('ALL')).toBe('ALL');
      expect(parseExpenseKindFilter('invalid')).toBe('ALL');
    });
  });

  describe('parseCashflowFilter', () => {
    it('accepts PAYABLE and RECEIVABLE', () => {
      expect(parseCashflowFilter('PAYABLE')).toBe('PAYABLE');
      expect(parseCashflowFilter('RECEIVABLE')).toBe('RECEIVABLE');
    });

    it('falls back to ALL for missing or invalid values', () => {
      expect(parseCashflowFilter(null)).toBe('ALL');
      expect(parseCashflowFilter(undefined)).toBe('ALL');
      expect(parseCashflowFilter('')).toBe('ALL');
      expect(parseCashflowFilter('ALL')).toBe('ALL');
      expect(parseCashflowFilter('unknown')).toBe('ALL');
    });
  });
});
