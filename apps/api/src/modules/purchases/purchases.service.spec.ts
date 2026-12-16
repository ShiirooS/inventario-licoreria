import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import type { CreateReceiptRequest } from '@licoreria/contracts/purchases';
import type { PrismaService } from '../../kernel/prisma.service';
import type { RedisService } from '../../kernel/redis.service';
import type { StockLedgerService } from '../../kernel/stock-ledger.service';
import type { PurchasesRepository } from './purchases.repository';
import { PurchasesService } from './purchases.service';

const tx = {};
const lotRow = {
  id: 'lot1',
  lotCode: 'L-1',
  quantityReceived: 24,
  quantityRemaining: 24,
  unitCostCents: 500,
  expiresAt: null,
  receivedAt: new Date('2026-12-01T00:00:00Z'),
};
const request: CreateReceiptRequest = {
  supplierId: 's1',
  productId: 'p1',
  lotCode: 'L-1',
  quantity: 2,
  unit: 'CASE',
  unitCostCents: 500,
};

const setup = () => {
  const prisma = { $transaction: jest.fn((fn: (client: unknown) => unknown) => fn(tx)) };
  const repository = {
    findActiveProduct: jest.fn().mockResolvedValue({ id: 'p1', name: 'Cerveza', unitsPerCase: 12 }),
    findSupplier: jest.fn().mockResolvedValue({ id: 's1', name: 'Distribuidora' }),
    createSupplier: jest.fn(),
    listSuppliers: jest.fn(),
    listReceipts: jest.fn(),
  };
  const ledger = { receive: jest.fn().mockResolvedValue(lotRow) };
  const redis = { invalidate: jest.fn().mockResolvedValue(undefined) };
  const service = new PurchasesService(
    prisma as unknown as PrismaService,
    repository as unknown as PurchasesRepository,
    ledger as unknown as StockLedgerService,
    redis as unknown as RedisService,
  );
  return { service, repository, ledger, redis };
};

describe('PurchasesService.createReceipt', () => {
  it('receives 24 units for 2 cases of 12 and invalidates report caches', async () => {
    const { service, ledger, redis } = setup();
    const receipt = await service.createReceipt(request, 'u1');

    expect(ledger.receive).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ productId: 'p1', quantity: 24, type: 'ENTRY', supplierId: 's1', userId: 'u1' }),
    );
    expect(redis.invalidate).toHaveBeenCalledWith('reports:');
    expect(receipt).toMatchObject({ supplierName: 'Distribuidora', productName: 'Cerveza', quantityReceived: 24 });
  });

  it('converts the expiry to a Date for the ledger', async () => {
    const { service, ledger } = setup();
    await service.createReceipt({ ...request, expiresAt: '2030-01-01T00:00:00.000Z' }, 'u1');

    expect(ledger.receive.mock.calls[0][1].expiresAt).toEqual(new Date('2030-01-01T00:00:00.000Z'));
  });

  it('throws 404 when the supplier does not exist', async () => {
    const { service, repository, ledger } = setup();
    repository.findSupplier.mockResolvedValue(null);

    await expect(service.createReceipt(request, 'u1')).rejects.toBeInstanceOf(NotFoundException);
    expect(ledger.receive).not.toHaveBeenCalled();
  });

  it('throws 404 when the product is missing or inactive', async () => {
    const { service, repository, ledger } = setup();
    repository.findActiveProduct.mockResolvedValue(null);

    await expect(service.createReceipt(request, 'u1')).rejects.toBeInstanceOf(NotFoundException);
    expect(ledger.receive).not.toHaveBeenCalled();
  });

  it('throws 400 when the expiry is in the past', async () => {
    const { service, ledger } = setup();

    await expect(service.createReceipt({ ...request, expiresAt: '2020-01-01' }, 'u1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(ledger.receive).not.toHaveBeenCalled();
  });

  it('propagates the ledger conflict for a repeated lot', async () => {
    const { service, ledger, redis } = setup();
    ledger.receive.mockRejectedValue(new ConflictException('Lot L-1 already exists for this product'));

    await expect(service.createReceipt(request, 'u1')).rejects.toBeInstanceOf(ConflictException);
    expect(redis.invalidate).not.toHaveBeenCalled();
  });
});

describe('PurchasesService.createSupplier', () => {
  it('maps a duplicate name (P2002) to 409', async () => {
    const { service, repository } = setup();
    repository.createSupplier.mockRejectedValue(Object.assign(new Error('Unique'), { code: 'P2002' }));

    await expect(service.createSupplier({ name: 'Distribuidora' })).rejects.toBeInstanceOf(ConflictException);
  });
});
