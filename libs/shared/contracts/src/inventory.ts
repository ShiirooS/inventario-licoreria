export const MOVEMENT_TYPES = ['ENTRY', 'SALE', 'WASTE', 'ADJUSTMENT'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];
export const STOCK_UNITS = ['UNIT', 'CASE'] as const;
export type StockUnit = (typeof STOCK_UNITS)[number];

export interface StockItem {
  productId: string;
  barcode: string;
  productName: string;
  unitsPerCase: number;
  minStock: number;
  /** Units on hand, summed over every lot. */
  stock: number;
  /** stock <= minStock */
  low: boolean;
  /** Earliest expiry among lots with stock, ISO date or null. */
  nextExpiry: string | null;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  lotCode: string;
  type: MovementType;
  /** Signed units: positive in, negative out. */
  quantity: number;
  balanceAfter: number;
  reason: string | null;
  username: string;
  createdAt: string;
}

export interface CreateAdjustmentRequest {
  productId: string;
  /** WASTE requires quantity > 0 and removes it; ADJUSTMENT is signed and non-zero. */
  type: 'WASTE' | 'ADJUSTMENT';
  quantity: number;
  unit: StockUnit;
  reason: string;
}
