import type { RedisService } from '../../kernel/redis.service';
import type { ActiveProductRow, ReportsRepository, StockLotRow, TopSellingRow } from './reports.repository';
import { ReportsService } from './reports.service';
import { inventoryValueCents, sortTopSelling, toExpiringLots, toLowStock } from './summary.mapper';

const NOW = new Date('2026-12-16T18:00:00Z');
const DAY = 86_400_000;

const product = (overrides: Partial<ActiveProductRow>): ActiveProductRow => ({
  productId: 'p1',
  barcode: '779',
  productName: 'Ron',
  unitsPerCase: 12,
  minStock: 5,
  lots: [],
  ...overrides,
});

const topRow = (productId: string, unitsSold: number): TopSellingRow => ({
  productId,
  productName: productId,
  unitsSold,
  revenueCents: unitsSold * 100,
});

describe('reports mappers', () => {
  it('values inventory as quantityRemaining * unitCostCents summed over lots', () => {
    const lots = [
      { quantityRemaining: 3, unitCostCents: 1000 },
      { quantityRemaining: 10, unitCostCents: 250 },
    ];
    expect(inventoryValueCents(lots)).toBe(5500);
  });

  it('flags low stock at equality and excludes products above minStock', () => {
    const items = toLowStock([
      product({ productId: 'equal', minStock: 5, lots: [{ quantityRemaining: 5, expiresAt: null }] }),
      product({ productId: 'above', minStock: 5, lots: [{ quantityRemaining: 6, expiresAt: null }] }),
    ]);
    expect(items.map((item) => item.productId)).toEqual(['equal']);
    expect(items[0]).toMatchObject({ stock: 5, minStock: 5, low: true, nextExpiry: null });
  });

  it('sums stock across lots and reports the earliest expiry', () => {
    const [item] = toLowStock([
      product({
        minStock: 10,
        lots: [
          { quantityRemaining: 2, expiresAt: new Date('2027-02-01T00:00:00Z') },
          { quantityRemaining: 3, expiresAt: new Date('2027-01-01T00:00:00Z') },
        ],
      }),
    ]);
    expect(item.stock).toBe(5);
    expect(item.nextExpiry).toBe('2027-01-01T00:00:00.000Z');
  });

  it('orders top products by units, descending, at most 5', () => {
    const rows = [1, 9, 3, 7, 5, 2, 8].map((units, index) => topRow(`p${index}`, units));
    const sorted = sortTopSelling(rows);
    expect(sorted.map((row) => row.unitsSold)).toEqual([9, 8, 7, 5, 3]);
  });

  it('keeps only lots expiring within the window, soonest first', () => {
    const lots: StockLotRow[] = [
      { lotCode: 'late', productName: 'A', quantityRemaining: 1, unitCostCents: 1, expiresAt: new Date(NOW.getTime() + 20 * DAY) },
      { lotCode: 'soon', productName: 'B', quantityRemaining: 2, unitCostCents: 1, expiresAt: new Date(NOW.getTime() + 2 * DAY) },
      { lotCode: 'past', productName: 'C', quantityRemaining: 2, unitCostCents: 1, expiresAt: new Date(NOW.getTime() - DAY) },
      { lotCode: 'far', productName: 'D', quantityRemaining: 2, unitCostCents: 1, expiresAt: new Date(NOW.getTime() + 31 * DAY) },
      { lotCode: 'none', productName: 'E', quantityRemaining: 2, unitCostCents: 1, expiresAt: null },
    ];
    const expiring = toExpiringLots(lots, NOW, new Date(NOW.getTime() + 30 * DAY));
    expect(expiring.map((lot) => lot.lotCode)).toEqual(['soon', 'late']);
  });
});

describe('ReportsService.summary', () => {
  const buildService = (overrides: Partial<ReportsRepository> = {}) => {
    const repo = {
      salesSince: jest.fn().mockResolvedValue({ totalCents: 4500, count: 3 }),
      findLotsInStock: jest.fn().mockResolvedValue([
        { lotCode: 'L1', productName: 'Ron', quantityRemaining: 2, unitCostCents: 1000, expiresAt: null },
      ]),
      findActiveProducts: jest.fn().mockResolvedValue([]),
      findTopSelling: jest.fn().mockResolvedValue([topRow('a', 2), topRow('b', 4)]),
      ...overrides,
    };
    const redis = { cached: jest.fn((_key: string, _ttl: number, load: () => Promise<unknown>) => load()) };
    const service = new ReportsService(repo as unknown as ReportsRepository, redis as unknown as RedisService);
    return { service, repo, redis };
  };

  it('caches the summary under reports:summary for 60 seconds', async () => {
    const { service, redis } = buildService();
    await service.summary(NOW);
    expect(redis.cached).toHaveBeenCalledWith('reports:summary', 60, expect.any(Function));
  });

  it('maps every section and starts "today" at the Panama day start', async () => {
    const { service, repo } = buildService();
    const summary = await service.summary(NOW);
    expect(repo.salesSince).toHaveBeenCalledWith(new Date('2026-12-16T05:00:00.000Z'));
    expect(summary).toMatchObject({
      salesTodayCents: 4500,
      salesTodayCount: 3,
      inventoryValueCents: 2000,
      generatedAt: NOW.toISOString(),
    });
    expect(summary.topProducts.map((row) => row.productId)).toEqual(['b', 'a']);
  });
});
