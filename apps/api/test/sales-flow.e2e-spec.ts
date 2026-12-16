import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthTokens } from '@licoreria/contracts/auth';
import type { Category, Product } from '@licoreria/contracts/catalog';
import type { AuditEntry } from '@licoreria/contracts/audit';
import type { StockItem, StockMovement } from '@licoreria/contracts/inventory';
import type { Supplier } from '@licoreria/contracts/purchases';
import type { Sale } from '@licoreria/contracts/sales';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configure-app';

/** Runs against real PostgreSQL and Redis with the seed applied. Every test creates its own product. */
describe('Inventory flow (e2e)', () => {
  let app: INestApplication;
  let admin: string;
  let cashier: string;
  let warehouse: string;
  let categoryId: string;
  let supplierId: string;

  const seedPassword = process.env.SEED_PASSWORD ?? '';
  const api = () => request(app.getHttpServer());
  const tryLogin = (username: string, password: string) => api().post('/api/auth/login').send({ username, password });
  const login = async (username: string): Promise<AuthTokens> =>
    (await tryLogin(username, seedPassword).expect(200)).body;
  const get = (path: string, token: string) => api().get(`/api${path}`).auth(token, { type: 'bearer' });
  const post = (path: string, token: string, body: object) =>
    api().post(`/api${path}`).auth(token, { type: 'bearer' }).send(body);

  const createProduct = async (overrides: Partial<Product> = {}): Promise<Product> => {
    const body = {
      barcode: randomUUID().slice(0, 18),
      name: `E2E ${randomUUID()}`,
      categoryId,
      volumeMl: 750,
      abv: 35,
      priceCents: 1299,
      taxRate: 10,
      unitsPerCase: 12,
      minStock: 5,
      ...overrides,
    };
    return (await post('/catalog/products', admin, body).expect(201)).body;
  };

  const receive = (productId: string, quantity: number, overrides: object = {}) =>
    post('/purchases/receipts', warehouse, {
      supplierId,
      productId,
      lotCode: randomUUID().slice(0, 12),
      quantity,
      unit: 'UNIT',
      unitCostCents: 700,
      ...overrides,
    });

  const stockOf = async (productId: string): Promise<StockItem | undefined> => {
    const { body } = await get('/inventory/stock', admin).expect(200);
    return (body as StockItem[]).find((item) => item.productId === productId);
  };

  const sell = (productId: string, quantity: number, ageConfirmed = true) =>
    post('/sales', cashier, { items: [{ productId, quantity }], paymentMethod: 'CASH', ageConfirmed });

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = module.createNestApplication();
    configureApp(app);
    await app.init();
    admin = (await login('admin')).accessToken;
    cashier = (await login('cajero')).accessToken;
    warehouse = (await login('bodega')).accessToken;
    categoryId = ((await get('/catalog/categories', admin).expect(200)).body as Category[])[0]!.id;
    supplierId = ((await get('/purchases/suppliers', admin).expect(200)).body as Supplier[])[0]!.id;
  });

  afterEach(() => {
    delete process.env.FLAGS_OFF;
  });

  afterAll(() => app.close());

  it('AC-01 rejects bad credentials without revealing whether the user exists', async () => {
    const wrong = await tryLogin('admin', `${seedPassword}-wrong`).expect(401);
    const unknown = await tryLogin('ghost', `${seedPassword}-wrong`).expect(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('AC-02 uses each refresh token once', async () => {
    const { refreshToken } = await login('cajero');
    const rotated = await api().post('/api/auth/refresh').send({ refreshToken }).expect(200);
    await api().post('/api/auth/refresh').send({ refreshToken }).expect(401);
    await api().post('/api/auth/logout').send({ refreshToken: rotated.body.refreshToken }).expect(204);
    await api().post('/api/auth/refresh').send({ refreshToken: rotated.body.refreshToken }).expect(401);
  });

  it('AC-03 enforces session and role', async () => {
    await api().get('/api/catalog/products').expect(401);
    await post('/catalog/products', cashier, {}).expect(403);
    await get('/audit', cashier).expect(403);
  });

  it('AC-05 rejects a repeated barcode', async () => {
    const { barcode } = await createProduct();
    const body = { barcode, name: 'Copy', categoryId, volumeMl: 1, abv: 0, priceCents: 1, taxRate: 7, unitsPerCase: 1, minStock: 0 };
    await post('/catalog/products', admin, body).expect(409);
  });

  it('AC-09 and AC-06 receives and wastes by case, leaving a kardex trail', async () => {
    const { id } = await createProduct();
    await receive(id, 2, { unit: 'CASE' }).expect(201);
    expect((await stockOf(id))?.stock).toBe(24);

    const waste = { productId: id, type: 'WASTE', quantity: 1, unit: 'CASE', reason: 'Caja rota' };
    await post('/inventory/adjustments', warehouse, waste).expect(201);
    const { body } = await get(`/inventory/movements?productId=${id}`, admin).expect(200);
    expect((body as StockMovement[])[0]).toMatchObject({
      type: 'WASTE',
      quantity: -12,
      balanceAfter: 12,
      username: 'bodega',
      reason: 'Caja rota',
    });
  });

  it('AC-07 and AC-08 refuses to waste more than the stock and flags low stock', async () => {
    const { id } = await createProduct({ minStock: 5 });
    await receive(id, 5).expect(201);
    const waste = { productId: id, type: 'WASTE', quantity: 6, unit: 'UNIT', reason: 'Demasiado' };
    await post('/inventory/adjustments', warehouse, waste).expect(409);
    expect(await stockOf(id)).toMatchObject({ stock: 5, low: true });
  });

  it('applies signed adjustments', async () => {
    const { id } = await createProduct();
    const adjust = (quantity: number) =>
      post('/inventory/adjustments', admin, { productId: id, type: 'ADJUSTMENT', quantity, unit: 'UNIT', reason: 'Conteo' });
    await adjust(4).expect(201);
    expect((await adjust(-1).expect(201)).body.stock).toBe(3);
    await adjust(0).expect(400);
  });

  it('AC-10 and AC-13 sells from the oldest lot first and totals on the server', async () => {
    const { id } = await createProduct();
    await receive(id, 3).expect(201);
    await receive(id, 10).expect(201);

    const sale: Sale = (await sell(id, 5).expect(201)).body;
    expect(sale).toMatchObject({ subtotalCents: 6495, taxCents: 650, totalCents: 7145 });

    const { body } = await get(`/inventory/movements?productId=${id}`, admin).expect(200);
    const sold = (body as StockMovement[]).filter(({ type }) => type === 'SALE');
    const steps = sold.map(({ quantity, balanceAfter }) => `${quantity} leaves ${balanceAfter}`);
    expect(steps.sort()).toEqual(['-2 leaves 8', '-3 leaves 10']);
  });

  it('AC-11 needs the age confirmation for alcohol only', async () => {
    const rum = await createProduct();
    const soda = await createProduct({ abv: 0, taxRate: 7 });
    await receive(rum.id, 1).expect(201);
    await receive(soda.id, 1).expect(201);
    await sell(rum.id, 1, false).expect(422);
    expect((await stockOf(rum.id))?.stock).toBe(1);
    await sell(soda.id, 1, false).expect(201);
  });

  it('AC-12 sells the last unit only once under concurrency', async () => {
    const { id } = await createProduct();
    await receive(id, 1).expect(201);
    const responses = await Promise.all([sell(id, 1), sell(id, 1), sell(id, 1)]);
    expect(responses.map(({ status }) => status).sort()).toEqual([201, 409, 409]);
    expect((await stockOf(id))?.stock).toBe(0);
  });

  it('BR-06 rolls back the whole sale when one product is short', async () => {
    const [full, empty] = [await createProduct(), await createProduct()];
    await receive(full.id, 5).expect(201);
    const items = [full, empty].map(({ id }) => ({ productId: id, quantity: 1 }));
    await post('/sales', cashier, { items, paymentMethod: 'CARD', ageConfirmed: true }).expect(409);
    expect((await stockOf(full.id))?.stock).toBe(5);
  });

  it('BR-08 rejects a price sent by the client', async () => {
    const { id } = await createProduct();
    const items = [{ productId: id, quantity: 1, unitPriceCents: 1 }];
    await post('/sales', cashier, { items, paymentMethod: 'CASH', ageConfirmed: true }).expect(400);
  });

  it('AC-14 and AC-15 reports and audits the sale', async () => {
    const { id } = await createProduct();
    await receive(id, 1).expect(201);
    await sell(id, 1).expect(201);
    const summary = (await get('/reports/summary', admin).expect(200)).body;
    expect(summary.salesTodayCount).toBeGreaterThan(0);
    const audit: AuditEntry[] = (await get('/audit', admin).expect(200)).body;
    expect(audit.find(({ entityId, action }) => entityId === id && action === 'stock.sale')?.username).toBe('cajero');
  });

  it('AC-16 turns off one module and keeps the rest working', async () => {
    process.env.FLAGS_OFF = 'module.sales';
    await get('/sales', cashier).expect(503);
    await get('/catalog/products', cashier).expect(200);
    expect((await get('/flags', cashier).expect(200)).body).toMatchObject({ 'module.sales': false, 'module.catalog': true });
  });
});
