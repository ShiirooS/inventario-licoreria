import { render, screen, within } from '@testing-library/react';
import type { AuditEntry } from '@licoreria/contracts/audit';
import { browserClient } from '@licoreria/core/http/browser-client';
import { createTranslate } from '@licoreria/core/i18n/translate';
import { auditMessages } from '@licoreria/core/i18n/audit';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';
import { AuditScreen } from './audit-screen';

const entries: AuditEntry[] = [
  {
    id: 'a1',
    username: 'cajero',
    action: 'stock.sale',
    entity: 'Sale',
    entityId: 's1',
    detail: { quantity: -2, balanceAfter: 8, reason: null },
    createdAt: '2026-12-16T15:00:00.000Z',
  },
];

const renderAudit = () =>
  render(
    <QueryProvider>
      <AuditScreen.Provider t={createTranslate(auditMessages)}>
        <AuditScreen.Root>
          <AuditScreen.Header />
          <AuditScreen.Table />
        </AuditScreen.Root>
      </AuditScreen.Provider>
    </QueryProvider>,
  );

describe('AuditScreen', () => {
  it('shows the translated action, the user and the signed quantity', async () => {
    jest.spyOn(browserClient, 'get').mockResolvedValue({ data: entries });
    renderAudit();
    const table = await screen.findByRole('table', { name: 'Auditoría' });
    expect(within(table).getByText('Venta')).toBeInTheDocument();
    expect(within(table).getByText('cajero')).toBeInTheDocument();
    expect(within(table).getByText('-2')).toBeInTheDocument();
    expect(within(table).getByText('8')).toBeInTheDocument();
  });

  it('shows the empty state when there are no entries', async () => {
    jest.spyOn(browserClient, 'get').mockResolvedValue({ data: [] });
    renderAudit();
    expect(await screen.findByText('Todavía no hay movimientos registrados.')).toBeInTheDocument();
  });
});
