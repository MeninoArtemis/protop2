import { describe, expect, it } from 'vitest';
import {
  attainText,
  calcSalePreview,
  goalPct,
  goalsText,
  unitGoals,
  unitTotals,
} from './production-sales-math';

describe('production-sales-math', () => {
  describe('unitTotals', () => {
    it('keeps different units separate and formats with pt-BR numbers', () => {
      const items = [
        { unit: 'pct', quantity: 100 },
        { unit: 'kg', quantity: 50 },
        { unit: 'pct', quantity: 60 },
      ];

      expect(
        unitTotals(
          items,
          (item) => item.unit,
          (item) => item.quantity,
        ),
      ).toBe('160 pct · 50 kg');
    });

    it('returns "0" when list is empty', () => {
      expect(
        unitTotals(
          [],
          () => 'pct',
          () => 0,
        ),
      ).toBe('0');
    });

    it('defaults blank units to "un"', () => {
      const items = [{ unit: '', quantity: 12.5 }];
      expect(
        unitTotals(
          items,
          (item) => item.unit,
          (item) => item.quantity,
        ),
      ).toBe('12,5 un');
    });
  });

  describe('goalPct, unitGoals, goalsText, attainText', () => {
    it('calculates rounded percentage or null when goal is missing/zero', () => {
      expect(goalPct(160, 150)).toBe(107);
      expect(goalPct(120, 150)).toBe(80);
      expect(goalPct(100, 0)).toBeNull();
      expect(goalPct(100, null)).toBeNull();
    });

    it('aggregates goals per unit ignoring items without goal', () => {
      const map = unitGoals([
        { unit: 'pct', quantity: 160, goal: 150 },
        { unit: 'pct', quantity: 40, goal: null },
        { unit: 'kg', quantity: 80, goal: 100 },
      ]);

      expect(map).toEqual({
        pct: { goal: 150, qty: 160 },
        kg: { goal: 100, qty: 80 },
      });
      expect(goalsText(map)).toBe('150 pct · 100 kg');
      expect(attainText(map)).toBe('107% pct · 80% kg');
    });

    it('shows single percentage without unit suffix when only one unit has a goal', () => {
      const map = unitGoals([{ unit: 'pct', quantity: 160, goal: 150 }]);
      expect(goalsText(map)).toBe('150 pct');
      expect(attainText(map)).toBe('107%');
    });

    it('returns em-dash when no items have goals', () => {
      const map = unitGoals([{ unit: 'pct', quantity: 50, goal: 0 }]);
      expect(goalsText(map)).toBe('—');
      expect(attainText(map)).toBe('—');
    });
  });

  describe('calcSalePreview', () => {
    it('computes gross, net total, net unit price, and available finished stock', () => {
      const preview = calcSalePreview({
        qty: 60,
        unitPrice: 15,
        discount: 50,
        finishedStock: 160,
      });

      expect(preview.gross).toBe(900);
      expect(preview.total).toBe(850);
      expect(preview.netUnit).toBeCloseTo(850 / 60, 6);
      expect(preview.availableFinished).toBe(160);
    });

    it('adds back editingSameProductQty to available finished stock', () => {
      const preview = calcSalePreview({
        qty: 40,
        unitPrice: 10,
        discount: 0,
        finishedStock: 100,
        editingSameProductQty: 60,
      });

      expect(preview.gross).toBe(400);
      expect(preview.total).toBe(400);
      expect(preview.netUnit).toBe(10);
      expect(preview.availableFinished).toBe(160);
    });

    it('clamps total at 0 and returns null availableFinished when stock is absent', () => {
      const preview = calcSalePreview({
        qty: 10,
        unitPrice: 5,
        discount: 80,
        finishedStock: null,
      });

      expect(preview.gross).toBe(50);
      expect(preview.total).toBe(0);
      expect(preview.netUnit).toBe(0);
      expect(preview.availableFinished).toBeNull();
    });
  });
});
