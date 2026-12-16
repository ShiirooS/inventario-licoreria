import { lineTaxCents } from './tax';

describe('lineTaxCents', () => {
  it('applies the 10% alcohol rate over the whole line', () => {
    expect(lineTaxCents(1299, 2, 10)).toBe(260);
  });

  it('rounds half a cent up', () => {
    expect(lineTaxCents(5, 1, 10)).toBe(1);
  });

  it('is zero for exempt products', () => {
    expect(lineTaxCents(1299, 3, 0)).toBe(0);
  });
});
