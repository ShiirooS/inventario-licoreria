import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Product } from '@licoreria/contracts/catalog';
import { ApiFailure } from '@licoreria/core/http/api-failure';
import { browserClient } from '@licoreria/core/http/browser-client';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { purchasesMessages } from '@licoreria/core/i18n/purchases';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';
import { PurchasesScreen } from './purchases-screen';

const product: Product = {
  id: 'p1',
  barcode: '7501',
  name: 'Ron Viejo',
  category: { id: 'c1', name: 'Ron' },
  volumeMl: 750,
  abv: 40,
  priceCents: 1500,
  taxRate: 7,
  unitsPerCase: 12,
  minStock: 5,
  active: true,
};

const responses: Record<string, unknown> = {
  '/purchases/suppliers': [{ id: 's1', name: 'Distribuidora', ruc: null, phone: null }],
  '/catalog/products?pageSize=100': { items: [product], total: 1, page: 1, pageSize: 100 },
  '/purchases/receipts': [],
};

const renderPurchases = () => {
  render(
    <QueryProvider>
      <PurchasesScreen.Provider t={createTranslate(purchasesMessages)}>
        <PurchasesScreen.Root>
          <PurchasesScreen.Header />
          <PurchasesScreen.ReceiptForm />
          <PurchasesScreen.ReceiptsTable />
        </PurchasesScreen.Root>
      </PurchasesScreen.Provider>
    </QueryProvider>,
  );
};

const fillForm = async () => {
  await userEvent.click(screen.getByRole('button', { name: 'Nueva compra' }));
  await screen.findByRole('option', { name: 'Distribuidora' });
  await screen.findByRole('option', { name: 'Ron Viejo' });
  await userEvent.selectOptions(screen.getByLabelText('Proveedor'), 's1');
  await userEvent.selectOptions(screen.getByLabelText('Producto'), 'p1');
  await userEvent.type(screen.getByLabelText('Lote'), 'L-1');
  await userEvent.type(screen.getByLabelText('Cantidad'), '2');
  await userEvent.selectOptions(screen.getByLabelText('Unidad de compra'), 'CASE');
  await userEvent.type(screen.getByLabelText('Costo unitario (USD)'), '12.50');
  await userEvent.click(screen.getByRole('button', { name: 'Registrar compra' }));
};

describe('PurchasesScreen', () => {
  beforeEach(() => {
    jest.spyOn(browserClient, 'get').mockImplementation(async (url: string) => ({ data: responses[url] }) as never);
  });

  it('sends the cost in cents and the case unit', async () => {
    const post = jest.spyOn(browserClient, 'post').mockResolvedValue({ data: {} });
    renderPurchases();
    await fillForm();
    expect(post).toHaveBeenCalledWith(
      '/purchases/receipts',
      expect.objectContaining({ lotCode: 'L-1', quantity: 2, unit: 'CASE', unitCostCents: 1250 }),
    );
  });

  it('closes the panel and confirms after saving', async () => {
    jest.spyOn(browserClient, 'post').mockResolvedValue({ data: {} });
    renderPurchases();
    await fillForm();
    expect(await screen.findByText('Compra registrada. El stock ya está actualizado.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows the conflict when the lot already exists', async () => {
    jest.spyOn(browserClient, 'post').mockRejectedValue(new ApiFailure(409, 'lot exists'));
    renderPurchases();
    await fillForm();
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un lote con ese código.');
  });
});
