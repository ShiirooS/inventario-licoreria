import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { SessionUser } from '@licoreria/contracts/auth';
import { CreateSaleDto } from './sales.dto';
import { SalesRepository } from './sales.repository';
import { SalesService } from './sales.service';
import { StockLedgerService } from '../../kernel/stock-ledger.service';
import { RedisService } from '../../kernel/redis.service';

const ids = {
  beer: '11111111-1111-4111-8111-111111111111',
  juice: '22222222-2222-4222-8222-222222222222',
  rum: '33333333-3333-4333-8333-333333333333',
};

const product = (id: string, overrides: Partial<{ name: string; abv: number; priceCents: number; taxRate: number }> = {}) => ({
  id,
  name: `product ${id.slice(0, 4)}`,
  abv: 0,
  priceCents: 1000,
  taxRate: 7,
  active: true,
  ...overrides,
});

const user: SessionUser = { id: 'u1', username: 'ana', fullName: 'Ana Pérez', role: 'CASHIER' };

const dto = (items: { productId: string; quantity: number }[], ageConfirmed = true): CreateSaleDto =>
  ({ items, paymentMethod: 'CASH', ageConfirmed }) as CreateSaleDto;

describe('SalesService.checkout', () => {
  let calls: string[];
  let tx: object;
  let repository: { transaction: jest.Mock; findActiveProducts: jest.Mock; createSale: jest.Mock };
  let ledger: { lock: jest.Mock; consume: jest.Mock };
  let redis: { invalidate: jest.Mock };
  let service: SalesService;

  const setProducts = (...products: ReturnType<typeof product>[]) =>
    repository.findActiveProducts.mockImplementation(async () => {
      calls.push('read products');
      return products;
    });

  beforeEach(() => {
    calls = [];
    tx = {};
    repository = {
      transaction: jest.fn((work) => work(tx)),
      findActiveProducts: jest.fn(),
      createSale: jest.fn(async () => {
        calls.push('create sale');
        return { id: 'sale-1', number: 7, createdAt: new Date('2026-12-16T10:00:00.000Z') };
      }),
    };
    ledger = {
      lock: jest.fn(async () => {
        calls.push('lock');
      }),
      consume: jest.fn(async () => {
        calls.push('consume');
      }),
    };
    redis = { invalidate: jest.fn(async () => undefined) };
    service = new SalesService(
      repository as unknown as SalesRepository,
      ledger as unknown as StockLedgerService,
      redis as unknown as RedisService,
    );
  });

  it('totals mixed tax rates per line, rounded to the cent', async () => {
    setProducts(
      product(ids.beer, { priceCents: 1000, taxRate: 7 }),
      product(ids.juice, { priceCents: 500, taxRate: 15 }),
    );

    const sale = await service.checkout(
      dto([
        { productId: ids.beer, quantity: 2 },
        { productId: ids.juice, quantity: 3 },
      ]),
      user,
    );

    expect(sale.subtotalCents).toBe(3500);
    expect(sale.taxCents).toBe(140 + 225);
    expect(sale.totalCents).toBe(3865);
    expect(repository.createSale).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ subtotalCents: 3500, taxCents: 365, totalCents: 3865 }),
    );
  });

  it('merges repeated products into one line and one consume', async () => {
    setProducts(product(ids.beer, { priceCents: 1000 }));

    const sale = await service.checkout(
      dto([
        { productId: ids.beer, quantity: 1 },
        { productId: ids.beer, quantity: 2 },
      ]),
      user,
    );

    expect(sale.items).toHaveLength(1);
    expect(sale.items[0]).toMatchObject({ quantity: 3, subtotalCents: 3000 });
    expect(ledger.consume).toHaveBeenCalledTimes(1);
    expect(ledger.consume).toHaveBeenCalledWith(tx, expect.objectContaining({ productId: ids.beer, quantity: 3 }));
  });

  it('returns 422 without age confirmation and consumes nothing', async () => {
    setProducts(product(ids.rum, { abv: 40 }));

    await expect(service.checkout(dto([{ productId: ids.rum, quantity: 1 }], false), user)).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
    expect(ledger.consume).not.toHaveBeenCalled();
    expect(repository.createSale).not.toHaveBeenCalled();
  });

  it('does not require age confirmation for products with abv 0', async () => {
    setProducts(product(ids.juice, { abv: 0 }));

    await expect(service.checkout(dto([{ productId: ids.juice, quantity: 1 }], false), user)).resolves.toMatchObject({
      id: 'sale-1',
    });
    expect(ledger.consume).toHaveBeenCalledTimes(1);
  });

  it('returns 404 when a product is missing or inactive', async () => {
    setProducts(product(ids.beer));

    await expect(
      service.checkout(
        dto([
          { productId: ids.beer, quantity: 1 },
          { productId: ids.juice, quantity: 1 },
        ]),
        user,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(ledger.consume).not.toHaveBeenCalled();
  });

  it('prices from the catalog, ignoring any client-sent price', async () => {
    setProducts(product(ids.beer, { priceCents: 1000 }));
    const request = dto([{ productId: ids.beer, quantity: 1 }]);
    (request.items[0] as unknown as Record<string, number>).unitPriceCents = 1;

    const sale = await service.checkout(request, user);

    expect(sale.items[0].unitPriceCents).toBe(1000);
    expect(sale.subtotalCents).toBe(1000);
  });

  it('propagates a ledger conflict and does not invalidate reports', async () => {
    setProducts(product(ids.beer));
    ledger.consume.mockRejectedValueOnce(new ConflictException('Insufficient stock'));

    await expect(service.checkout(dto([{ productId: ids.beer, quantity: 1 }]), user)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(redis.invalidate).not.toHaveBeenCalled();
  });

  it('locks products before reading them', async () => {
    setProducts(product(ids.beer));

    await service.checkout(dto([{ productId: ids.beer, quantity: 1 }]), user);

    expect(ledger.lock).toHaveBeenCalledWith(tx, [ids.beer]);
    expect(calls.slice(0, 2)).toEqual(['lock', 'read products']);
  });

  it('invalidates report caches after the transaction and records the cashier name', async () => {
    setProducts(product(ids.beer));

    const sale = await service.checkout(dto([{ productId: ids.beer, quantity: 1 }]), user);

    expect(redis.invalidate).toHaveBeenCalledWith('reports:');
    expect(sale.cashier).toBe('Ana Pérez');
    expect(sale.number).toBe(7);
  });
});
