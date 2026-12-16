import { startOfPanamaDay } from './panama-day';

describe('startOfPanamaDay', () => {
  it('returns 05:00 UTC of the same date for a mid-day Panama time', () => {
    expect(startOfPanamaDay(new Date('2026-12-16T18:00:00Z')).toISOString()).toBe('2026-12-16T05:00:00.000Z');
  });

  it('keeps 03:00 UTC in the previous Panama day', () => {
    expect(startOfPanamaDay(new Date('2026-12-16T03:00:00Z')).toISOString()).toBe('2026-12-15T05:00:00.000Z');
  });

  it('starts the new day exactly at 05:00 UTC', () => {
    expect(startOfPanamaDay(new Date('2026-12-16T04:59:59.999Z')).toISOString()).toBe('2026-12-15T05:00:00.000Z');
    expect(startOfPanamaDay(new Date('2026-12-16T05:00:00.000Z')).toISOString()).toBe('2026-12-16T05:00:00.000Z');
  });

  it('crosses the year boundary', () => {
    expect(startOfPanamaDay(new Date('2027-01-01T02:00:00Z')).toISOString()).toBe('2026-12-31T05:00:00.000Z');
  });
});
