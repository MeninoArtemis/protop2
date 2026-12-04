import { describe, expect, it } from 'vitest';
import {
  formatCurrency,
  formatDate,
  formatIsoDate,
  formatNumber,
  getDueStatus,
  todayIso,
} from './formatters';

describe('formatters', () => {
  describe('formatCurrency', () => {
    it('formats positive numbers as BRL with regular space', () => {
      expect(formatCurrency(1234.5)).toBe('R$ 1.234,50');
    });

    it('formats zero and non-numeric fallback values as R$ 0,00', () => {
      expect(formatCurrency(0)).toBe('R$ 0,00');
      expect(formatCurrency(null)).toBe('R$ 0,00');
      expect(formatCurrency(undefined)).toBe('R$ 0,00');
      expect(formatCurrency(Number.NaN)).toBe('R$ 0,00');
    });

    it('formats negative values in pt-BR BRL format', () => {
      expect(formatCurrency(-42.5)).toBe('-R$ 42,50');
    });
  });

  describe('formatNumber', () => {
    it('formats numbers with pt-BR separators and at most 2 fraction digits', () => {
      expect(formatNumber(1250.567)).toBe('1.250,57');
      expect(formatNumber(1000)).toBe('1.000');
      expect(formatNumber(null)).toBe('0');
    });
  });

  describe('formatIsoDate and todayIso', () => {
    it('formats local Date instance as YYYY-MM-DD', () => {
      const sample = new Date(2026, 11, 3); // Dec 3, 2026
      expect(formatIsoDate(sample)).toBe('2026-12-03');
    });

    it('returns today as YYYY-MM-DD', () => {
      expect(todayIso()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('formatDate', () => {
    it('formats ISO date string to DD/MM/YYYY', () => {
      expect(formatDate('2026-12-03')).toBe('03/12/2026');
    });

    it('formats full ISO timestamp string to DD/MM/YYYY', () => {
      expect(formatDate('2026-12-03T14:30:00.000Z')).toBe('03/12/2026');
    });

    it('returns em dash when date is empty or nullish', () => {
      expect(formatDate('')).toBe('—');
      expect(formatDate(null)).toBe('—');
      expect(formatDate(undefined)).toBe('—');
    });
  });

  describe('getDueStatus', () => {
    const refToday = '2026-12-03';

    it('returns Vencida / neg / rank 0 when due date is before refToday', () => {
      expect(getDueStatus('2026-12-02', refToday)).toEqual({
        label: 'Vencida',
        cls: 'neg',
        rank: 0,
      });
    });

    it('returns Vence hoje / warn / rank 1 when due date equals refToday', () => {
      expect(getDueStatus('2026-12-03', refToday)).toEqual({
        label: 'Vence hoje',
        cls: 'warn',
        rank: 1,
      });
    });

    it('returns Em dia / pos / rank 2 when due date is after refToday', () => {
      expect(getDueStatus('2026-12-04', refToday)).toEqual({
        label: 'Em dia',
        cls: 'pos',
        rank: 2,
      });
    });

    it('returns Sem data / muted / rank 3 when due date is missing', () => {
      expect(getDueStatus(null, refToday)).toEqual({
        label: 'Sem data',
        cls: 'muted',
        rank: 3,
      });
      expect(getDueStatus('', refToday)).toEqual({
        label: 'Sem data',
        cls: 'muted',
        rank: 3,
      });
    });
  });
});
