import { toNum, round2, parseIsoDate, formatIsoDate } from './decimal.util';

describe('decimal and date utils', () => {
  it('converts numbers and string-like decimals safely', () => {
    expect(toNum('12.345')).toBe(12.345);
    expect(toNum(null)).toBe(0);
    expect(round2(10.556)).toBe(10.56);
  });

  it('parses and formats YYYY-MM-DD dates in UTC without timezone shift', () => {
    const parsed = parseIsoDate('2026-12-01');
    expect(formatIsoDate(parsed)).toBe('2026-12-01');
    expect(formatIsoDate(null)).toBeNull();
  });
});
