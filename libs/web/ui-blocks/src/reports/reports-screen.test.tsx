import { render, screen, within } from '@testing-library/react';
import type { ReportSummary } from '@licoreria/contracts/reports';
import { browserClient } from '@licoreria/core/http/browser-client';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { reportsMessages } from '@licoreria/core/i18n/reports';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';
import { ReportsScreen } from './reports-screen';

const summary: ReportSummary = {
  salesTodayCents: 12345,
  salesTodayCount: 3,
  inventoryValueCents: 50000,
  topProducts: [{ productId: 'p2', productName: 'Cerveza', unitsSold: 7, revenueCents: 2100 }],
  lowStock: [
    { productId: 'p1', barcode: '7501', productName: 'Ron Viejo', unitsPerCase: 12, minStock: 5, stock: 2, low: true, nextExpiry: null },
  ],
  expiringLots: [],
  generatedAt: '2026-12-16T12:00:00.000Z',
};

const renderReports = () =>
  render(
    <QueryProvider>
      <ReportsScreen.Provider t={createTranslate(reportsMessages)}>
        <ReportsScreen.Root>
          <ReportsScreen.Header />
          <ReportsScreen.Stats />
          <ReportsScreen.TopProducts />
          <ReportsScreen.LowStock />
          <ReportsScreen.ExpiringLots />
        </ReportsScreen.Root>
      </ReportsScreen.Provider>
    </QueryProvider>,
  );

describe('ReportsScreen', () => {
  it('shows the summary values and the low stock products', async () => {
    jest.spyOn(browserClient, 'get').mockResolvedValue({ data: summary });
    renderReports();
    expect(await screen.findByText(/123[.,]45/)).toBeInTheDocument();
    expect(screen.getByText('Ventas de hoy')).toBeInTheDocument();
    expect(within(screen.getByRole('table', { name: 'Stock bajo' })).getByText('Ron Viejo')).toBeInTheDocument();
    expect(within(screen.getByRole('table', { name: 'Más vendidos (30 días)' })).getByText('Cerveza')).toBeInTheDocument();
  });

  it('shows the error state when the summary fails', async () => {
    jest.spyOn(browserClient, 'get').mockRejectedValue(new Error('down'));
    renderReports();
    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar los reportes');
  });
});
