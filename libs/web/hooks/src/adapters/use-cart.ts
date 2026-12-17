import { cartTotals, useCartStore } from '@licoreria/core/stores/cart-store';

/** The only door from the UI to the cart store. */
export const useCart = () => {
  const lines = useCartStore((state) => state.lines);
  const add = useCartStore((state) => state.add);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const clear = useCartStore((state) => state.clear);
  return {
    lines,
    totals: cartTotals(lines),
    hasAlcohol: lines.some((line) => line.product.abv > 0),
    add,
    setQuantity,
    clear,
  };
};
