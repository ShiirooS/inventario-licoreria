import type { StockUnit } from './inventory';

export interface Supplier {
  id: string;
  name: string;
  ruc: string | null;
  phone: string | null;
}

export interface CreateSupplierRequest {
  name: string;
  ruc?: string;
  phone?: string;
}

export interface CreateReceiptRequest {
  supplierId: string;
  productId: string;
  lotCode: string;
  quantity: number;
  unit: StockUnit;
  /** Cost per single unit, in cents. */
  unitCostCents: number;
  expiresAt?: string;
}

export interface Receipt {
  id: string;
  supplierName: string;
  productName: string;
  lotCode: string;
  quantityReceived: number;
  quantityRemaining: number;
  unitCostCents: number;
  expiresAt: string | null;
  receivedAt: string;
}
