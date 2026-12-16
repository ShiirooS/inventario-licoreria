import { create } from 'zustand';
import type { Product } from '@licoreria/contracts/catalog';
import { lineTaxCents } from '@licoreria/contracts/tax';

export interface CartLine {
  product: Product;
  quantity: number;
}

export interface CartTotals {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
}

export const cartTotals = (lines: CartLine[]): CartTotals => {
  const subtotalCents = lines.reduce((sum, { product, quantity }) => sum + product.priceCents * quantity, 0);
  const taxCents = lines.reduce(
    (sum, { product, quantity }) => sum + lineTaxCents(product.priceCents, quantity, product.taxRate),
    0,
  );
  return { subtotalCents, taxCents, totalCents: subtotalCents + taxCents };
};

interface CartState {
  lines: CartLine[];
  add: (product: Product) => void;
  /** A quantity of 0 or less removes the line. */
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
}

export const useCartStore = create<CartState>()((set) => ({
  lines: [],
  add: (product) =>
    set((state) => {
      const exists = state.lines.some((line) => line.product.id === product.id);
      if (!exists) return { lines: [...state.lines, { product, quantity: 1 }] };
      return {
        lines: state.lines.map((line) =>
          line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        ),
      };
    }),
  setQuantity: (productId, quantity) =>
    set((state) => ({
      lines:
        quantity <= 0
          ? state.lines.filter((line) => line.product.id !== productId)
          : state.lines.map((line) => (line.product.id === productId ? { ...line, quantity } : line)),
    })),
  clear: () => set({ lines: [] }),
}));
