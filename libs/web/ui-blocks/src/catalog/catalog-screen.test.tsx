import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SessionUser } from '@licoreria/contracts/auth';
import type { Category, Product } from '@licoreria/contracts/catalog';
import type { Page } from '@licoreria/contracts/common';
import { ApiFailure } from '@licoreria/core/http/api-failure';
import { browserClient } from '@licoreria/core/http/browser-client';
import { catalogMessages } from '@licoreria/core/i18n/catalog';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';
import { CatalogScreen } from './catalog-screen';

const category: Category = { id: 'cat-1', name: 'Cervezas' };
const product: Product = {
  id: 'p1',
  barcode: '7501',
  name: 'Cerveza Test',
  category,
  volumeMl: 355,
  abv: 5,
  priceCents: 150,
  taxRate: 7,
  unitsPerCase: 24,
  minStock: 10,
  active: true,
};
const productPage: Page<Product> = { items: [product], total: 1, page: 1, pageSize: 20 };
const admin: SessionUser = { id: 'u1', username: 'admin', fullName: 'Admin', role: 'ADMIN' };
const cashier: SessionUser = { ...admin, id: 'u2', username: 'cajero', fullName: 'Cajero', role: 'CASHIER' };

const mockApi = (user: SessionUser) =>
  jest.spyOn(browserClient, 'get').mockImplementation(async (url: string) => {
    if (url === '/auth/me') return { data: user } as never;
    if (url === '/catalog/categories') return { data: [category] } as never;
    return { data: productPage } as never;
  });

const renderScreen = () =>
  render(
    <QueryProvider>
      <CatalogScreen.Provider t={createTranslate(catalogMessages)}>
        <CatalogScreen.Root>
          <CatalogScreen.Header />
          <CatalogScreen.Filters />
          <CatalogScreen.Table />
          <CatalogScreen.Editor />
        </CatalogScreen.Root>
      </CatalogScreen.Provider>
    </QueryProvider>,
  );

const fillNewProduct = async () => {
  await userEvent.click(await screen.findByRole('button', { name: 'Nuevo producto' }));
  await userEvent.type(screen.getByLabelText('Código de barras'), '7502');
  await userEvent.type(screen.getByLabelText('Nombre'), 'Ron Test');
  await screen.findByRole('option', { name: 'Cervezas' });
  await userEvent.selectOptions(screen.getByLabelText('Categoría'), 'cat-1');
  await userEvent.type(screen.getByLabelText('Volumen (ml)'), '750');
  await userEvent.type(screen.getByLabelText('Alcohol (%)'), '40');
  await userEvent.type(screen.getByLabelText('Precio (USD)'), '12.50');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
};

describe('CatalogScreen', () => {
  it('lists products', async () => {
    mockApi(admin);
    renderScreen();
    expect(await screen.findByText('Cerveza Test')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument();
  });

  it('hides edit controls from a cashier', async () => {
    mockApi(cashier);
    renderScreen();
    expect(await screen.findByText('Cerveza Test')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Desactivar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nuevo producto' })).not.toBeInTheDocument();
  });

  it('sends the price in cents when creating', async () => {
    mockApi(admin);
    const post = jest.spyOn(browserClient, 'post').mockResolvedValue({ data: product });
    renderScreen();
    await fillNewProduct();
    expect(post).toHaveBeenCalledWith(
      '/catalog/products',
      expect.objectContaining({ barcode: '7502', name: 'Ron Test', categoryId: 'cat-1', priceCents: 1250 }),
    );
  });

  it('shows the API message when the barcode is taken', async () => {
    mockApi(admin);
    jest
      .spyOn(browserClient, 'post')
      .mockRejectedValue(new ApiFailure(409, 'Ya existe un producto con ese código de barras'));
    renderScreen();
    await fillNewProduct();
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un producto con ese código de barras');
  });
});
