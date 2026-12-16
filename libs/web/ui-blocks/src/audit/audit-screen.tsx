import { createContext, useContext, type ReactNode } from 'react';
import type { AuditEntry } from '@licoreria/contracts/audit';
import type { Translate } from '@licoreria/core/i18n/translate';
import { formatDateTime } from '@licoreria/core/format/format';
import { useAuditEntries } from '@licoreria/hooks/audit/use-audit';
import { DataTable } from '@licoreria/ui-compounds/data-table';
import { Page } from '@licoreria/ui-compounds/page';
import { ErrorMessage, InfoMessage } from '@licoreria/ui-primitives/messages';

interface AuditContextValue {
  t: Translate;
  entries: AuditEntry[];
}

const AuditContext = createContext<AuditContextValue | null>(null);

const useAuditScreen = (): AuditContextValue => {
  const value = useContext(AuditContext);
  if (!value) throw new Error('AuditScreen pieces must be inside AuditScreen.Provider');
  return value;
};

interface ProviderProps {
  t: Translate;
  children: ReactNode;
}

const Provider = ({ t, children }: ProviderProps) => {
  const { data, isPending, isError } = useAuditEntries();
  if (isPending) return <InfoMessage>{t('loading')}</InfoMessage>;
  if (isError || !data) return <ErrorMessage>{t('error')}</ErrorMessage>;
  return <AuditContext.Provider value={{ t, entries: data }}>{children}</AuditContext.Provider>;
};

const Root = ({ children }: { children: ReactNode }) => (
  <Page.Root>
    <Page.Body>{children}</Page.Body>
  </Page.Root>
);

const Header = () => {
  const { t } = useAuditScreen();
  return (
    <Page.Header>
      <Page.Title>{t('title')}</Page.Title>
    </Page.Header>
  );
};

const signed = (value: unknown): string => {
  if (typeof value !== 'number') return '—';
  return value > 0 ? `+${value}` : String(value);
};

const text = (value: unknown): string => (typeof value === 'string' && value ? value : '—');

const Table = () => {
  const { t, entries } = useAuditScreen();
  if (entries.length === 0) return <InfoMessage>{t('noEntries')}</InfoMessage>;
  return (
    <DataTable.Root label={t('title')}>
      <DataTable.Head>
        <DataTable.HeadCell>{t('date')}</DataTable.HeadCell>
        <DataTable.HeadCell>{t('user')}</DataTable.HeadCell>
        <DataTable.HeadCell>{t('action')}</DataTable.HeadCell>
        <DataTable.NumberHeadCell>{t('quantity')}</DataTable.NumberHeadCell>
        <DataTable.NumberHeadCell>{t('balance')}</DataTable.NumberHeadCell>
        <DataTable.HeadCell>{t('reason')}</DataTable.HeadCell>
      </DataTable.Head>
      <DataTable.Body>
        {entries.map((entry) => (
          <DataTable.Row key={entry.id}>
            <DataTable.Cell>{formatDateTime(entry.createdAt)}</DataTable.Cell>
            <DataTable.Cell>{entry.username}</DataTable.Cell>
            <DataTable.Cell>{t(`action.${entry.action}`)}</DataTable.Cell>
            <DataTable.NumberCell>{signed(entry.detail.quantity)}</DataTable.NumberCell>
            <DataTable.NumberCell>{typeof entry.detail.balanceAfter === 'number' ? entry.detail.balanceAfter : '—'}</DataTable.NumberCell>
            <DataTable.Cell>{text(entry.detail.reason)}</DataTable.Cell>
          </DataTable.Row>
        ))}
      </DataTable.Body>
    </DataTable.Root>
  );
};

export const AuditScreen = { Provider, Root, Header, Table };
