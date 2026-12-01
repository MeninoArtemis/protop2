import { computeStatsFromAggregates } from './inventory-ledger.service';

describe('computeStatsFromAggregates', () => {
  it('computes weighted average cost including extra freight and subtracts consumptions and losses', () => {
    const stats = computeStatsFromAggregates({
      boughtQuantity: 100,
      boughtCost: 550, // e.g. 100 kg * R$ 5.00 + R$ 50.00 freight
      usedQuantity: 30,
      lostQuantity: 10,
    });

    expect(stats.stock).toBe(60);
    expect(stats.averageCost).toBe(5.5);
    expect(stats.stockValue).toBe(330);
  });

  it('returns zero average cost when nothing has been bought yet', () => {
    const stats = computeStatsFromAggregates({
      boughtQuantity: 0,
      boughtCost: 0,
      usedQuantity: 0,
      lostQuantity: 0,
    });

    expect(stats.stock).toBe(0);
    expect(stats.averageCost).toBe(0);
    expect(stats.stockValue).toBe(0);
  });
});
