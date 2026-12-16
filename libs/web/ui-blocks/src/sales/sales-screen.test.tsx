import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '@licoreria/contracts/catalog';
import type { Sale } from '@licoreria/contracts/sales';
import { ApiFailure } from '@licoreria/core/http/api-failure';
import { browserClient } from '@licoreria/core/http/browser-client';
import { formatMoney } from '@licoreria/core/format/format';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { salesMessages } from '@licoreria/core/i18n/sales';
import { useCartStore } from '@licoreria/core/stores/cart-store';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';
import { SalesScreen } from './sales-screen';

const product = (overrides: Partial<Product>): Product => ({
  id: 'p1',
  barcode: '750',
  name: 'Ron Añejo',
  category: { id: 'c1', name: 'Ron' },
  volumeMl: 750,
  abv: 40,
  priceCents: 1000,
  taxRate: 7,
  unitsPerCase: 12,
  minStock: 1,
  active: true,
  ...overrides,
});

const sale: Sale = {
  id: 's1',
  number: 15,
  cashier: 'cajero',
  paymentMethod: 'CASH',
  items: [{ productId: 'p1', productName: 'Ron Añejo', quantity: 2, unitPriceCents: 1000, taxCents: 140, subtotalCents: 2000 }],
  subtotalCents: 2000,
  taxCents: 140,
  totalCents: 2140,
  createdAt: '2026-12-16T12:00:00Z',
};

const renderSales = () =>
  render(
    <QueryProvider>
      <SalesScreen.Provider t={createTranslate(salesMessages)}>
        <SalesScreen.Root>
          <SalesScreen.Header />
          <SalesScreen.ProductPicker />
          <SalesScreen.Cart />
          <SalesScreen.Receipt />
        </SalesScreen.Root>
      </SalesScreen.Provider>
    </QueryProvider>,
  );

const fillCart = (overrides: Partial<Product> = {}, quantity = 2) =>
  useCartStore.setState({ lines: [{ product: product(overrides), quantity }] });

beforeEach(() => {
  useCartStore.setState({ lines: [] });
  jest.spyOn(browserClient, 'get').mockResolvedValue({ data: { items: [], total: 0, page: 1, pageSize: 12 } });
});

afterEach(() => jest.restoreAllMocks());

describe('SalesScreen', () => {
  it('shows subtotal, ITBMS and total of the cart', () => {
    fillCart({ abv: 0, priceCents: 1000, taxRate: 7 }, 2);
    renderSales();
    expect(screen.getByText(formatMoney(2000))).toBeInTheDocument();
    expect(screen.getByText(formatMoney(140))).toBeInTheDocument();
    expect(screen.getByText(formatMoney(2140))).toBeInTheDocument();
  });

  it('blocks charging an alcoholic cart until the age is confirmed', async () => {
    fillCart({ abv: 40 });
    renderSales();
    const charge = screen.getByRole('button', { name: 'Cobrar' });
    expect(charge).toBeDisabled();
    await userEvent.click(screen.getByLabelText('Confirmo que el cliente es mayor de 18 años'));
    expect(charge).toBeEnabled();
  });

  it('does not ask for age confirmation for a soft drink', () => {
    fillCart({ abv: 0 });
    renderSales();
    expect(screen.queryByLabelText('Confirmo que el cliente es mayor de 18 años')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cobrar' })).toBeEnabled();
  });

  it('sends only productId and quantity, then clears the cart and shows the receipt', async () => {
    fillCart({ abv: 0 }, 2);
    const post = jest.spyOn(browserClient, 'post').mockResolvedValue({ data: sale });
    renderSales();
    await userEvent.click(screen.getByRole('button', { name: 'Cobrar' }));
    expect(post).toHaveBeenCalledWith('/sales', {
      items: [{ productId: 'p1', quantity: 2 }],
      paymentMethod: 'CASH',
      ageConfirmed: false,
    });
    expect(await screen.findByText('Venta registrada')).toBeInTheDocument();
    expect(screen.getByText('La venta está vacía')).toBeInTheDocument();
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('keeps the cart when the server refuses the sale', async () => {
    fillCart({ abv: 0 }, 2);
    jest.spyOn(browserClient, 'post').mockRejectedValue(new ApiFailure(409, 'Sin stock suficiente'));
    renderSales();
    await userEvent.click(screen.getByRole('button', { name: 'Cobrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sin stock suficiente');
    expect(useCartStore.getState().lines).toHaveLength(1);
  });
});
