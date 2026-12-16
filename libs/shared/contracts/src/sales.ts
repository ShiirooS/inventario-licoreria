export const PAYMENT_METHODS = ['CASH', 'CARD', 'YAPPY'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface CreateSaleRequest {
  items: { productId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
  /** Must be true when any item has abv > 0. */
  ageConfirmed: boolean;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  taxCents: number;
  /** unitPriceCents * quantity, before tax. */
  subtotalCents: number;
}

export interface Sale {
  id: string;
  number: number;
  cashier: string;
  paymentMethod: PaymentMethod;
  items: SaleItem[];
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
  createdAt: string;
}
