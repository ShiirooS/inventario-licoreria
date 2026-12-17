import type { Category, Product as ProductRecord } from '@prisma/client';
import type { Product } from '@licoreria/contracts/catalog';

export type ProductWithCategory = ProductRecord & { category: Category };

export const toProduct = (product: ProductWithCategory): Product => ({
  id: product.id,
  barcode: product.barcode,
  name: product.name,
  category: { id: product.category.id, name: product.category.name },
  volumeMl: product.volumeMl,
  abv: product.abv,
  priceCents: product.priceCents,
  taxRate: product.taxRate,
  unitsPerCase: product.unitsPerCase,
  minStock: product.minStock,
  active: product.active,
});
