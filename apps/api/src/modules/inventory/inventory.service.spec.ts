import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { SessionUser } from '@licoreria/contracts/auth';
import { CreateAdjustmentDto } from './inventory.dto';
import { InventoryService } from './inventory.service';

const user: SessionUser = { id: 'u1', username: 'bodega', fullName: 'Bodega', role: 'WAREHOUSE' };
const PRODUCT_ID = '7d1f0c2a-5b8e-4f6a-9c3d-2e1b0a9f8e7d';

const dto = (overrides: Partial<CreateAdjustmentDto>): CreateAdjustmentDto =>
  Object.assign(new CreateAdjustmentDto(), {
    productId: PRODUCT_ID,
    type: 'WASTE',
    quantity: 1,
    unit: 'UNIT',
    reason: 'Botella rota',
    ...overrides,
  });

const productRow = (overrides: Record<string, unknown> = {}) => ({
  id: PRODUCT_ID,
  barcode: '750',
  name: 'Ron',
  unitsPerCase: 12,
  minStock: 5,
  lots: [{ quantityRemaining: 10, expiresAt: null }],
  ...overrides,
});

const setup = (stockRow: unknown = productRow()) => {
  const tx = {};
  const repository = {
    activeProductsWithLots: jest.fn(),
    findStockProduct: jest.fn().mockResolvedValue(stockRow),
    findUnitsPerCase: jest.fn().mockResolvedValue({ unitsPerCase: 12 }),
    lastLotCostCents: jest.fn().mockResolvedValue(1500),
    recentMovements: jest.fn(),
  };
  const ledger = { consume: jest.fn(), receive: jest.fn() };
  const redis = { invalidate: jest.fn() };
  const prisma = { $transaction: jest.fn((callback: (client: unknown) => unknown) => callback(tx)) };
  const service = new InventoryService(prisma as never, ledger as never, redis as never, repository as never);
  return { service, repository, ledger, redis, prisma };
};

describe('InventoryService.adjust', () => {
  it('converts cases into units with unitsPerCase', async () => {
    const { service, ledger } = setup();
    await service.adjust(dto({ type: 'WASTE', quantity: 2, unit: 'CASE' }), user);
    expect(ledger.consume).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ quantity: 24, type: 'WASTE' }));
  });

  it('rejects waste with zero or negative quantity without touching stock', async () => {
    const { service, ledger } = setup();
    await expect(service.adjust(dto({ type: 'WASTE', quantity: -1 }), user)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.adjust(dto({ type: 'WASTE', quantity: 0 }), user)).rejects.toBeInstanceOf(BadRequestException);
    expect(ledger.consume).not.toHaveBeenCalled();
  });

  it('consumes the absolute value for a negative adjustment', async () => {
    const { service, ledger, repository } = setup();
    await service.adjust(dto({ type: 'ADJUSTMENT', quantity: -3 }), user);
    expect(ledger.consume).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ quantity: 3, type: 'ADJUSTMENT' }));
    expect(ledger.receive).not.toHaveBeenCalled();
    expect(repository.lastLotCostCents).not.toHaveBeenCalled();
  });

  it('receives a positive adjustment with the last lot cost', async () => {
    const { service, ledger } = setup();
    await service.adjust(dto({ type: 'ADJUSTMENT', quantity: 2, unit: 'CASE' }), user);
    expect(ledger.receive).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        quantity: 24,
        unitCostCents: 1500,
        type: 'ADJUSTMENT',
        lotCode: expect.stringMatching(/^ADJ-\d{8}-[0-9a-f]{6}$/),
      }),
    );
    expect(ledger.consume).not.toHaveBeenCalled();
  });

  it('rejects a zero adjustment', async () => {
    const { service } = setup();
    await expect(service.adjust(dto({ type: 'ADJUSTMENT', quantity: 0 }), user)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns 404 for a missing product', async () => {
    const { service, repository, ledger } = setup();
    repository.findUnitsPerCase.mockResolvedValue(null);
    await expect(service.adjust(dto({ quantity: 1 }), user)).rejects.toBeInstanceOf(NotFoundException);
    expect(ledger.consume).not.toHaveBeenCalled();
  });

  it('invalidates the reports cache after the transaction and returns the updated item', async () => {
    const { service, redis } = setup(productRow({ lots: [{ quantityRemaining: 9, expiresAt: null }] }));
    const item = await service.adjust(dto({ quantity: 1 }), user);
    expect(redis.invalidate).toHaveBeenCalledWith('reports:');
    expect(item.stock).toBe(9);
  });
});

describe('InventoryService.stock', () => {
  it('sums lots and flags low stock when stock equals minStock', async () => {
    const { service, repository } = setup();
    repository.activeProductsWithLots.mockResolvedValue([
      productRow({ minStock: 10, lots: [{ quantityRemaining: 4, expiresAt: null }, { quantityRemaining: 6, expiresAt: null }] }),
    ]);
    const [item] = await service.stock(false);
    expect(item).toMatchObject({ stock: 10, minStock: 10, low: true });
  });

  it('ignores empty lots when computing nextExpiry', async () => {
    const { service, repository } = setup();
    repository.activeProductsWithLots.mockResolvedValue([
      productRow({
        lots: [
          { quantityRemaining: 0, expiresAt: new Date('2026-01-01T00:00:00.000Z') },
          { quantityRemaining: 3, expiresAt: new Date('2027-05-01T00:00:00.000Z') },
          { quantityRemaining: 2, expiresAt: new Date('2027-03-01T00:00:00.000Z') },
        ],
      }),
    ]);
    const [item] = await service.stock(false);
    expect(item.nextExpiry).toBe('2027-03-01T00:00:00.000Z');
  });

  it('returns null nextExpiry when no lot with stock has an expiry', async () => {
    const { service, repository } = setup();
    repository.activeProductsWithLots.mockResolvedValue([
      productRow({ lots: [{ quantityRemaining: 0, expiresAt: new Date('2026-01-01T00:00:00.000Z') }] }),
    ]);
    const [item] = await service.stock(false);
    expect(item.nextExpiry).toBeNull();
  });

  it('keeps only low items when lowOnly is set', async () => {
    const { service, repository } = setup();
    repository.activeProductsWithLots.mockResolvedValue([
      productRow({ id: 'a', minStock: 2, lots: [{ quantityRemaining: 10, expiresAt: null }] }),
      productRow({ id: 'b', minStock: 20, lots: [{ quantityRemaining: 10, expiresAt: null }] }),
    ]);
    const items = await service.stock(true);
    expect(items.map((item) => item.productId)).toEqual(['b']);
  });
});
