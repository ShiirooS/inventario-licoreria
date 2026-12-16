import type { StockItem, StockMovement } from '@licoreria/contracts/inventory';

export interface StockProductRow {
  id: string;
  barcode: string;
  name: string;
  unitsPerCase: number;
  minStock: number;
  lots: { quantityRemaining: number; expiresAt: Date | null }[];
}

export interface MovementRow {
  id: string;
  productId: string;
  type: StockMovement['type'];
  quantity: number;
  balanceAfter: number;
  reason: string | null;
  createdAt: Date;
  product: { name: string };
  lot: { lotCode: string };
  user: { username: string };
}

const earliestExpiry = (lots: StockProductRow['lots']): string | null => {
  const dates = lots
    .filter((lot) => lot.quantityRemaining > 0 && lot.expiresAt !== null)
    .map((lot) => (lot.expiresAt as Date).getTime());
  return dates.length === 0 ? null : new Date(Math.min(...dates)).toISOString();
};

export const toStockItem = (product: StockProductRow): StockItem => {
  const stock = product.lots.reduce((sum, lot) => sum + lot.quantityRemaining, 0);
  return {
    productId: product.id,
    barcode: product.barcode,
    productName: product.name,
    unitsPerCase: product.unitsPerCase,
    minStock: product.minStock,
    stock,
    low: stock <= product.minStock,
    nextExpiry: earliestExpiry(product.lots),
  };
};

export const toStockMovement = (row: MovementRow): StockMovement => ({
  id: row.id,
  productId: row.productId,
  productName: row.product.name,
  lotCode: row.lot.lotCode,
  type: row.type,
  quantity: row.quantity,
  balanceAfter: row.balanceAfter,
  reason: row.reason,
  username: row.user.username,
  createdAt: row.createdAt.toISOString(),
});
