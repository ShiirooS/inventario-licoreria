import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProductDto, ProductQueryDto } from './catalog.dto';

const validProduct = {
  barcode: '7501234567890',
  name: 'Ron Viejo',
  categoryId: '6f1c2c4e-0b7d-4c1e-9d55-1a2b3c4d5e6f',
  volumeMl: 750,
  abv: 40,
  priceCents: 1500,
  taxRate: 10,
  unitsPerCase: 12,
  minStock: 0,
};

const errorsFor = async (overrides: Record<string, unknown>) =>
  validate(plainToInstance(CreateProductDto, { ...validProduct, ...overrides }));

describe('CreateProductDto', () => {
  it('accepts a valid product', async () => {
    expect(await errorsFor({})).toHaveLength(0);
  });

  it('rejects taxRate 8', async () => {
    const errors = await errorsFor({ taxRate: 8 });
    expect(errors.map((error) => error.property)).toContain('taxRate');
  });

  it('rejects abv 101', async () => {
    const errors = await errorsFor({ abv: 101 });
    expect(errors.map((error) => error.property)).toContain('abv');
  });

  it('rejects a barcode shorter than 4 characters', async () => {
    const errors = await errorsFor({ barcode: '123' });
    expect(errors.map((error) => error.property)).toContain('barcode');
  });
});

describe('ProductQueryDto', () => {
  it('converts numeric query strings and applies defaults', async () => {
    const query = plainToInstance(ProductQueryDto, { page: '2', pageSize: '50' });
    expect(query.page).toBe(2);
    expect(query.pageSize).toBe(50);
    expect(await validate(query)).toHaveLength(0);
  });

  it('defaults page to 1 and pageSize to 20', () => {
    const query = plainToInstance(ProductQueryDto, {});
    expect(query.page).toBe(1);
    expect(query.pageSize).toBe(20);
  });

  it('rejects pageSize above 100', async () => {
    const errors = await validate(plainToInstance(ProductQueryDto, { pageSize: '101' }));
    expect(errors.map((error) => error.property)).toContain('pageSize');
  });
});
