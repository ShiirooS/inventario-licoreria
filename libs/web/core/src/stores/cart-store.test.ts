import type { Product } from '@licoreria/contracts/catalog';
import { cartTotals, useCartStore } from './cart-store';

const product = (overrides: Partial<Product>): Product => ({
  id: 'p1',
  barcode: '1',
  name: 'Cerveza',
  category: { id: 'c1', name: 'Cervezas' },
  volumeMl: 355,
  abv: 5,
  priceCents: 1000,
  taxRate: 7,
  unitsPerCase: 24,
  minStock: 1,
  active: true,
  ...overrides,
});

beforeEach(() => useCartStore.setState({ lines: [] }));

describe('cartTotals', () => {
  it('sums subtotal, ITBMS per line and total in cents', () => {
    const lines = [
      { product: product({ priceCents: 1000, taxRate: 7 }), quantity: 2 },
      { product: product({ id: 'p2', priceCents: 333, taxRate: 10 }), quantity: 1 },
    ];
    expect(cartTotals(lines)).toEqual({ subtotalCents: 2333, taxCents: 140 + 33, totalCents: 2333 + 173 });
  });

  it('is zero for an empty cart', () => {
    expect(cartTotals([])).toEqual({ subtotalCents: 0, taxCents: 0, totalCents: 0 });
  });
});

describe('cart store', () => {
  it('adds a product once and increases its quantity', () => {
    const { add } = useCartStore.getState();
    add(product({}));
    add(product({}));
    expect(useCartStore.getState().lines).toEqual([{ product: product({}), quantity: 2 }]);
  });

  it('setQuantity to 0 removes the line', () => {
    useCartStore.getState().add(product({}));
    useCartStore.getState().setQuantity('p1', 0);
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('setQuantity changes the quantity of one line', () => {
    useCartStore.getState().add(product({}));
    useCartStore.getState().setQuantity('p1', 5);
    expect(useCartStore.getState().lines[0]?.quantity).toBe(5);
  });

  it('clear empties the cart', () => {
    useCartStore.getState().add(product({}));
    useCartStore.getState().clear();
    expect(useCartStore.getState().lines).toEqual([]);
  });
});
