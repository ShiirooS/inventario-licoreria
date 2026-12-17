import { MovementType, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const DAY_MS = 24 * 60 * 60 * 1000;
const BCRYPT_COST = 10;
const ALCOHOL_TAX = 10;
const SOFT_DRINK_TAX = 7;
const ENTRY_REASON = 'Entrada inicial (seed)';

const prisma = new PrismaClient();

type UserSeed = { username: string; fullName: string; role: Role };

const USERS: UserSeed[] = [
  { username: 'admin', fullName: 'Administrador', role: Role.ADMIN },
  { username: 'cajero', fullName: 'Cajero demo', role: Role.CASHIER },
  { username: 'bodega', fullName: 'Encargado de bodega demo', role: Role.WAREHOUSE },
];

const CATEGORIES = ['Ron', 'Whisky', 'Cerveza', 'Vino', 'Vodka', 'Seco', 'Mezcladores'];

const SUPPLIERS = [
  { name: 'Distribuidora del Istmo', ruc: '155600001-2-2015', phone: '+507 200-0001' },
  { name: 'Licores Caribe', ruc: '8-812-1044', phone: '+507 200-0002' },
];

type LotSeed = {
  lotCode: string;
  supplier: number;
  quantity: number;
  unitCostCents: number;
  receivedDaysAgo: number;
  expiresInDays?: number;
};

type ProductSeed = {
  barcode: string;
  name: string;
  category: string;
  volumeMl: number;
  abv: number;
  priceCents: number;
  taxRate: number;
  unitsPerCase: number;
  minStock: number;
  lots: LotSeed[];
};

// Lots carry no sales yet, so quantityRemaining equals quantity and the kardex
// running balance matches the stock on hand.
const PRODUCTS: ProductSeed[] = [
  { barcode: '7500000000011', name: 'Ron Abuelo Añejo 750 ml', category: 'Ron', volumeMl: 750, abv: 40, priceCents: 2195, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 12,
    lots: [
      { lotCode: 'LOT-A', supplier: 0, quantity: 24, unitCostCents: 1400, receivedDaysAgo: 120 },
      { lotCode: 'LOT-B', supplier: 1, quantity: 18, unitCostCents: 1420, receivedDaysAgo: 30 },
    ] },
  { barcode: '7500000000028', name: 'Ron Abuelo Centuria 750 ml', category: 'Ron', volumeMl: 750, abv: 40, priceCents: 3495, taxRate: ALCOHOL_TAX, unitsPerCase: 6, minStock: 6,
    lots: [{ lotCode: 'LOT-A', supplier: 0, quantity: 12, unitCostCents: 2300, receivedDaysAgo: 90 }] },
  { barcode: '7500000000035', name: "Buchanan's Red Seal 750 ml", category: 'Whisky', volumeMl: 750, abv: 40, priceCents: 3995, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 12,
    lots: [{ lotCode: 'LOT-A', supplier: 0, quantity: 6, unitCostCents: 2600, receivedDaysAgo: 60 }] },
  { barcode: '7500000000042', name: 'Johnnie Walker Red Label 750 ml', category: 'Whisky', volumeMl: 750, abv: 40, priceCents: 2895, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 12,
    lots: [{ lotCode: 'LOT-A', supplier: 1, quantity: 24, unitCostCents: 1900, receivedDaysAgo: 45 }] },
  { barcode: '7500000000059', name: 'Cerveza Balboa lata 355 ml', category: 'Cerveza', volumeMl: 355, abv: 4.5, priceCents: 150, taxRate: ALCOHOL_TAX, unitsPerCase: 24, minStock: 48,
    lots: [
      { lotCode: 'LOT-A', supplier: 0, quantity: 96, unitCostCents: 85, receivedDaysAgo: 60 },
      { lotCode: 'LOT-B', supplier: 0, quantity: 72, unitCostCents: 88, receivedDaysAgo: 10 },
    ] },
  { barcode: '7500000000066', name: 'Cerveza Atlas lata 355 ml', category: 'Cerveza', volumeMl: 355, abv: 4.5, priceCents: 135, taxRate: ALCOHOL_TAX, unitsPerCase: 24, minStock: 48,
    lots: [{ lotCode: 'LOT-A', supplier: 1, quantity: 48, unitCostCents: 80, receivedDaysAgo: 40 }] },
  { barcode: '7500000000073', name: 'Casillero del Diablo Cabernet 750 ml', category: 'Vino', volumeMl: 750, abv: 13.5, priceCents: 1699, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 6,
    lots: [{ lotCode: 'LOT-A', supplier: 1, quantity: 12, unitCostCents: 950, receivedDaysAgo: 75 }] },
  { barcode: '7500000000080', name: 'Concha y Toro Sauvignon Blanc 750 ml', category: 'Vino', volumeMl: 750, abv: 13, priceCents: 1399, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 6,
    lots: [
      { lotCode: 'LOT-A', supplier: 1, quantity: 18, unitCostCents: 800, receivedDaysAgo: 50 },
      { lotCode: 'LOT-B', supplier: 0, quantity: 6, unitCostCents: 820, receivedDaysAgo: 5 },
    ] },
  { barcode: '7500000000097', name: 'Smirnoff Vodka 750 ml', category: 'Vodka', volumeMl: 750, abv: 37.5, priceCents: 1595, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 6,
    lots: [{ lotCode: 'LOT-A', supplier: 0, quantity: 24, unitCostCents: 950, receivedDaysAgo: 100 }] },
  { barcode: '7500000000103', name: 'Absolut Vodka 750 ml', category: 'Vodka', volumeMl: 750, abv: 40, priceCents: 2195, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 12,
    lots: [{ lotCode: 'LOT-A', supplier: 0, quantity: 4, unitCostCents: 1350, receivedDaysAgo: 35 }] },
  { barcode: '7500000000110', name: 'Seco Herrerano 750 ml', category: 'Seco', volumeMl: 750, abv: 29, priceCents: 895, taxRate: ALCOHOL_TAX, unitsPerCase: 12, minStock: 24,
    lots: [
      { lotCode: 'LOT-A', supplier: 0, quantity: 6, unitCostCents: 500, receivedDaysAgo: 55 },
      { lotCode: 'LOT-B', supplier: 0, quantity: 4, unitCostCents: 510, receivedDaysAgo: 15 },
    ] },
  { barcode: '7500000000127', name: 'Seco Herrerano 375 ml', category: 'Seco', volumeMl: 375, abv: 29, priceCents: 495, taxRate: ALCOHOL_TAX, unitsPerCase: 24, minStock: 24,
    lots: [{ lotCode: 'LOT-A', supplier: 1, quantity: 48, unitCostCents: 260, receivedDaysAgo: 20 }] },
  { barcode: '7500000000134', name: 'Coca-Cola 500 ml', category: 'Mezcladores', volumeMl: 500, abv: 0, priceCents: 125, taxRate: SOFT_DRINK_TAX, unitsPerCase: 24, minStock: 24,
    lots: [{ lotCode: 'LOT-A', supplier: 0, quantity: 48, unitCostCents: 55, receivedDaysAgo: 12, expiresInDays: 15 }] },
  { barcode: '7500000000141', name: 'Agua Tónica Schweppes 355 ml', category: 'Mezcladores', volumeMl: 355, abv: 0, priceCents: 110, taxRate: SOFT_DRINK_TAX, unitsPerCase: 24, minStock: 12,
    lots: [
      { lotCode: 'LOT-A', supplier: 1, quantity: 36, unitCostCents: 50, receivedDaysAgo: 150, expiresInDays: 200 },
      { lotCode: 'LOT-B', supplier: 1, quantity: 3, unitCostCents: 50, receivedDaysAgo: 120, expiresInDays: -10 },
    ] },
];

function requireSeedPassword(): string {
  const password = process.env.SEED_PASSWORD;
  if (!password) {
    throw new Error('SEED_PASSWORD is required to seed the demo users');
  }
  return password;
}

async function seedUsers(password: string): Promise<string> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  for (const user of USERS) {
    await prisma.user.upsert({
      where: { username: user.username },
      update: {},
      create: { ...user, passwordHash },
    });
  }
  const admin = await prisma.user.findUniqueOrThrow({ where: { username: 'admin' } });
  return admin.id;
}

async function seedCategories(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const name of CATEGORIES) {
    const category = await prisma.category.upsert({ where: { name }, update: {}, create: { name } });
    ids.set(name, category.id);
  }
  return ids;
}

async function seedSuppliers(): Promise<string[]> {
  const ids: string[] = [];
  for (const supplier of SUPPLIERS) {
    const row = await prisma.supplier.upsert({ where: { name: supplier.name }, update: {}, create: supplier });
    ids.push(row.id);
  }
  return ids;
}

async function seedProduct(product: ProductSeed, categoryId: string): Promise<string> {
  const { lots: _lots, category: _category, ...data } = product;
  const row = await prisma.product.upsert({
    where: { barcode: product.barcode },
    update: {},
    create: { ...data, categoryId },
  });
  return row.id;
}

async function seedLotWithEntry(
  productId: string,
  lot: LotSeed,
  supplierId: string,
  adminId: string,
  now: Date,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.lot.findUnique({
      where: { productId_lotCode: { productId, lotCode: lot.lotCode } },
    });
    if (existing) return;

    const stock = await tx.lot.aggregate({
      where: { productId },
      _sum: { quantityRemaining: true },
    });
    const balanceAfter = (stock._sum.quantityRemaining ?? 0) + lot.quantity;

    const created = await tx.lot.create({
      data: {
        productId,
        supplierId,
        lotCode: lot.lotCode,
        quantityReceived: lot.quantity,
        quantityRemaining: lot.quantity,
        unitCostCents: lot.unitCostCents,
        receivedAt: new Date(now.getTime() - lot.receivedDaysAgo * DAY_MS),
        expiresAt: lot.expiresInDays === undefined ? null : new Date(now.getTime() + lot.expiresInDays * DAY_MS),
      },
    });

    await tx.stockMovement.create({
      data: {
        productId,
        lotId: created.id,
        type: MovementType.ENTRY,
        quantity: lot.quantity,
        balanceAfter,
        reason: ENTRY_REASON,
        userId: adminId,
      },
    });

    await tx.auditLog.create({
      data: {
        userId: adminId,
        action: 'stock.entry',
        entity: 'Product',
        entityId: productId,
        detail: {
          lotId: created.id,
          quantity: lot.quantity,
          balanceAfter,
          reason: ENTRY_REASON,
          saleId: null,
        },
      },
    });
  });
}

async function seedProductLots(
  productId: string,
  product: ProductSeed,
  supplierIds: string[],
  adminId: string,
  now: Date,
): Promise<void> {
  const oldestFirst = [...product.lots].sort((a, b) => b.receivedDaysAgo - a.receivedDaysAgo);
  for (const lot of oldestFirst) {
    await seedLotWithEntry(productId, lot, supplierIds[lot.supplier], adminId, now);
  }
}

async function main(): Promise<void> {
  const password = requireSeedPassword();
  const now = new Date();
  const adminId = await seedUsers(password);
  const categoryIds = await seedCategories();
  const supplierIds = await seedSuppliers();

  for (const product of PRODUCTS) {
    const categoryId = categoryIds.get(product.category);
    if (!categoryId) throw new Error(`Unknown category ${product.category}`);
    const productId = await seedProduct(product, categoryId);
    await seedProductLots(productId, product, supplierIds, adminId, now);
  }
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
