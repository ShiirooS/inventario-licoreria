import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SessionUser } from '@licoreria/contracts/auth';
import type { StockItem } from '@licoreria/contracts/inventory';
import { ApiFailure } from '@licoreria/core/http/api-failure';
import { browserClient } from '@licoreria/core/http/browser-client';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { inventoryMessages } from '@licoreria/core/i18n/inventory';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';
import { InventoryScreen } from './inventory-screen';

const lowItem: StockItem = {
  productId: 'p1',
  barcode: '779000000001',
  productName: 'Ron añejo',
  unitsPerCase: 12,
  minStock: 5,
  stock: 3,
  low: true,
  nextExpiry: null,
};

const userWithRole = (role: SessionUser['role']): SessionUser => ({
  id: 'u1',
  username: 'usuario',
  fullName: 'Usuario de prueba',
  role,
});

const mockApi = (role: SessionUser['role'], items: StockItem[] = [lowItem]) =>
  jest.spyOn(browserClient, 'get').mockImplementation(((url: string) => {
    const data = url === '/auth/me' ? userWithRole(role) : url === '/inventory/stock' ? items : [];
    return Promise.resolve({ data });
  }) as typeof browserClient.get);

const renderScreen = () => {
  render(
    <QueryProvider>
      <InventoryScreen.Provider t={createTranslate(inventoryMessages)}>
        <InventoryScreen.Root>
          <InventoryScreen.Header />
          <InventoryScreen.LowStockFilter />
          <InventoryScreen.StockTable />
          <InventoryScreen.DetailDrawer>
            <InventoryScreen.AdjustmentForm />
            <InventoryScreen.Kardex />
          </InventoryScreen.DetailDrawer>
        </InventoryScreen.Root>
      </InventoryScreen.Provider>
    </QueryProvider>,
  );
};

describe('InventoryScreen', () => {
  it('shows the low stock badge', async () => {
    mockApi('CASHIER');
    renderScreen();
    expect(await screen.findByText('Stock bajo')).toBeInTheDocument();
  });

  it('gives a cashier no way to select a product', async () => {
    mockApi('CASHIER');
    renderScreen();
    await screen.findByText('Ron añejo');
    expect(screen.queryByRole('button', { name: 'Seleccionar' })).not.toBeInTheDocument();
  });

  it('opens the product in a side panel and closes it', async () => {
    mockApi('ADMIN');
    renderScreen();
    await userEvent.click(await screen.findByRole('button', { name: 'Seleccionar' }));
    expect(screen.getByRole('dialog', { name: 'Ron añejo' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('sends a waste of one case with the right body', async () => {
    mockApi('WAREHOUSE');
    const post = jest.spyOn(browserClient, 'post').mockResolvedValue({ data: lowItem });
    renderScreen();
    await userEvent.click(await screen.findByRole('button', { name: 'Seleccionar' }));
    await userEvent.type(screen.getByLabelText('Cantidad'), '1');
    await userEvent.selectOptions(screen.getByLabelText('Unidad'), 'CASE');
    await userEvent.type(screen.getByLabelText('Motivo'), 'Rotura');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar movimiento' }));
    expect(post).toHaveBeenCalledWith('/inventory/adjustments', {
      productId: 'p1',
      type: 'WASTE',
      quantity: 1,
      unit: 'CASE',
      reason: 'Rotura',
    });
  });

  it('shows the server message when the adjustment is rejected with 409', async () => {
    mockApi('ADMIN');
    jest.spyOn(browserClient, 'post').mockRejectedValue(new ApiFailure(409, 'Stock insuficiente en el lote L-1'));
    renderScreen();
    await userEvent.click(await screen.findByRole('button', { name: 'Seleccionar' }));
    await userEvent.type(screen.getByLabelText('Cantidad'), '2');
    await userEvent.type(screen.getByLabelText('Motivo'), 'Merma');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar movimiento' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Stock insuficiente en el lote L-1');
  });
});
