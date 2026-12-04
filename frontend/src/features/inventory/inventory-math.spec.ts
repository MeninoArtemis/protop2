import { describe, expect, it } from 'vitest';
import {
  calcConsumptionPreview,
  calcEntryPreview,
  calcLossPreview,
} from './inventory-math';

describe('inventory-math', () => {
  describe('calcEntryPreview', () => {
    it('calculates total and effective unit cost including extra cost', () => {
      expect(calcEntryPreview(100, 4.5, 20)).toEqual({
        total: 470,
        effectiveUnitCost: 4.7,
      });
    });

    it('defaults extraCost to 0 when omitted', () => {
      expect(calcEntryPreview(50, 6)).toEqual({
        total: 300,
        effectiveUnitCost: 6,
      });
    });

    it('returns 0 effective unit cost when quantity is zero or negative', () => {
      expect(calcEntryPreview(0, 4.5, 20)).toEqual({
        total: 20,
        effectiveUnitCost: 0,
      });
      expect(calcEntryPreview(-5, 4.5, 20)).toEqual({
        total: -2.5,
        effectiveUnitCost: 0,
      });
    });
  });

  describe('calcConsumptionPreview', () => {
    it('calculates available stock, estimated cost, and remaining stock when creating', () => {
      expect(calcConsumptionPreview(30, 100, 4.7)).toEqual({
        availableStock: 100,
        estimatedCost: 141,
        remainingStock: 70,
      });
    });

    it('returns negative remaining stock when requested quantity exceeds stock', () => {
      expect(calcConsumptionPreview(120, 100, 5)).toEqual({
        availableStock: 100,
        estimatedCost: 600,
        remainingStock: -20,
      });
    });

    it('virtually restores previous quantity when editing the same material', () => {
      // Current stock is 70 after a previous 30kg consumption; editing to 50kg
      // restores 30kg -> 100kg available, leaving 50kg remaining.
      expect(calcConsumptionPreview(50, 70, 4.7, 30)).toEqual({
        availableStock: 100,
        estimatedCost: 235,
        remainingStock: 50,
      });
    });
  });

  describe('calcLossPreview', () => {
    it('calculates available stock and estimated cost when creating', () => {
      expect(calcLossPreview(10, 80, 4.5)).toEqual({
        availableStock: 80,
        estimatedCost: 45,
      });
    });

    it('virtually restores previous quantity when editing the same material', () => {
      expect(calcLossPreview(15, 70, 4.5, 10)).toEqual({
        availableStock: 80,
        estimatedCost: 67.5,
      });
    });
  });
});
