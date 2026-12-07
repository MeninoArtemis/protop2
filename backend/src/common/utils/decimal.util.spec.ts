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

  it('normalizes full ISO timestamps to UTC date and rejects invalid calendar dates', () => {
    expect(formatIsoDate(parseIsoDate('2026-12-01T15:30:00.000Z'))).toBe('2026-12-01');
    expect(() => parseIsoDate('2026-02-30')).toThrow('Invalid calendar date');
    expect(() => parseIsoDate('not-a-date')).toThrow('Invalid date');
  });
});
