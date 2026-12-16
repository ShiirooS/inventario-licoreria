import { formatDay, formatMoney, parseMoney } from './format';

describe('format', () => {
  it('formats cents', () => expect(formatMoney(1299)).toContain('12.99'));
  it('does not shift expiry days', () => expect(formatDay('2026-12-31T00:00:00.000Z')).toContain('31'));
  it.each([
    ['12.99', 1299],
    ['12,5', 1250],
    ['0.29', 29],
    ['abc', null],
    ['1.999', null],
    ['', null],
  ])('parses %s', (text, cents) => expect(parseMoney(text)).toBe(cents));
});
