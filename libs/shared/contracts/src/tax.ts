/** Tax for one sale line, rounded half up to the cent. Shared so the cart preview and the receipt always match. */
export const lineTaxCents = (unitPriceCents: number, quantity: number, taxRate: number): number =>
  Math.round((unitPriceCents * quantity * taxRate) / 100);
