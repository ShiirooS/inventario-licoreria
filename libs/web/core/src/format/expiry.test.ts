import { expiresSoon } from './expiry';

const now = Date.parse('2026-12-16T12:00:00.000Z');

describe('expiresSoon', () => {
  it.each([
    ['2026-12-31T00:00:00.000Z', true],
    ['2026-12-01T00:00:00.000Z', true],
    ['2027-03-01T00:00:00.000Z', false],
    [null, false],
  ])('%s -> %s', (date, expected) => {
    expect(expiresSoon(date, now)).toBe(expected);
  });
});
