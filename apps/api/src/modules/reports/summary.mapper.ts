import type { StockItem } from '@licoreria/contracts/inventory';
import type { ActiveProductRow, StockLotRow, TopSellingRow } from './reports.repository';

export const TOP_PRODUCTS_LIMIT = 5;

export const inventoryValueCents = (lots: Pick<StockLotRow, 'quantityRemaining' | 'unitCostCents'>[]): number =>
  lots.reduce((sum, lot) => sum + lot.quantityRemaining * lot.unitCostCents, 0);

export const sortTopSelling = (rows: TopSellingRow[]): TopSellingRow[] =>
  [...rows].sort((a, b) => b.unitsSold - a.unitsSold).slice(0, TOP_PRODUCTS_LIMIT);

const earliestExpiry = (lots: ActiveProductRow['lots']): Date | null =>
  lots.reduce<Date | null>(
    (earliest, lot) => (lot.expiresAt && (!earliest || lot.expiresAt < earliest) ? lot.expiresAt : earliest),
    null,
  );

export const toLowStock = (products: ActiveProductRow[]): StockItem[] =>
  products
    .map((product) => {
      const stock = product.lots.reduce((sum, lot) => sum + lot.quantityRemaining, 0);
      const expiry = earliestExpiry(product.lots);
      return {
        productId: product.productId,
        barcode: product.barcode,
        productName: product.productName,
        unitsPerCase: product.unitsPerCase,
        minStock: product.minStock,
        stock,
        low: stock <= product.minStock,
        nextExpiry: expiry ? expiry.toISOString() : null,
      };
    })
    .filter((item) => item.low);

export const toExpiringLots = (lots: StockLotRow[], now: Date, until: Date) =>
  lots
    .filter((lot) => lot.expiresAt !== null && lot.expiresAt >= now && lot.expiresAt <= until)
    .sort((a, b) => (a.expiresAt as Date).getTime() - (b.expiresAt as Date).getTime())
    .map((lot) => ({
      lotCode: lot.lotCode,
      productName: lot.productName,
      quantityRemaining: lot.quantityRemaining,
      expiresAt: (lot.expiresAt as Date).toISOString(),
    }));
