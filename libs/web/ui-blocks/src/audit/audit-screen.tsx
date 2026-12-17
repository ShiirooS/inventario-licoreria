import { createContext, useContext, type ReactNode } from 'react';
import type { AuditEntry } from '@licoreria/contracts/audit';
import type { Translate } from '@licoreria/core/i18n/translate';
import { formatDateTime } from '@licoreria/core/format/format';
import { useAuditEntries } from '@licoreria/hooks/audit/use-audit';
import { usePagedRows } from '@licoreria/hooks/paging/use-paged-rows';
import { BarList } from '@licoreria/ui-compounds/bar-list';
import { Card } from '@licoreria/ui-compounds/card';
import { DataTable } from '@licoreria/ui-compounds/data-table';
import { Page } from '@licoreria/ui-compounds/page';
import { Stat } from '@licoreria/ui-compounds/stat';
import { NeutralBadge, SuccessBadge, WarningBadge } from '@licoreria/ui-primitives/badges';
import { UserLabel } from '@licoreria/ui-primitives/media';
import { ErrorMessage, InfoMessage } from '@licoreria/ui-primitives/messages';
import { Paging } from '../paging/paging';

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

const unitsOf = (entry: AuditEntry): number => (typeof entry.detail.quantity === 'number' ? entry.detail.quantity : 0);

/** Adds up a measure per key, largest first. */
const totalsBy = (entries: AuditEntry[], key: (entry: AuditEntry) => string, measure: (entry: AuditEntry) => number) => {
  const totals = new Map<string, number>();
  for (const entry of entries) totals.set(key(entry), (totals.get(key(entry)) ?? 0) + measure(entry));
  return [...totals].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
};

const Stats = () => {
  const { t, entries } = useAuditScreen();
  const units = entries.map(unitsOf);
  const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
  return (
    <Stat.Group>
      <Stat.Root>
        <Stat.Mark name="receipt" />
        <Stat.Label>{t('statMovements')}</Stat.Label>
        <Stat.Value>{entries.length}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Mark name="in" />
        <Stat.Label>{t('statIn')}</Stat.Label>
        <Stat.Value>{sum(units.filter((value) => value > 0))}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Mark name="out" />
        <Stat.Label>{t('statOut')}</Stat.Label>
        <Stat.Value>{Math.abs(sum(units.filter((value) => value < 0)))}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Mark name="users" />
        <Stat.Label>{t('statUsers')}</Stat.Label>
        <Stat.Value>{new Set(entries.map(({ username }) => username)).size}</Stat.Value>
      </Stat.Root>
    </Stat.Group>
  );
};

const TotalsCard = ({ title, totals }: { title: string; totals: { name: string; value: number }[] }) => (
  <Card.Root>
    <Card.Title>{title}</Card.Title>
    <BarList.Root label={title}>
      {totals.map(({ name, value }) => (
        <BarList.Item key={name} name={name} value={value} max={totals[0]?.value ?? 0} display={String(value)} />
      ))}
    </BarList.Root>
  </Card.Root>
);

const Charts = () => {
  const { t, entries } = useAuditScreen();
  if (entries.length === 0) return null;
  return (
    <Page.Halves>
      <TotalsCard
        title={t('chartByAction')}
        totals={totalsBy(entries, ({ action }) => t(`action.${action}`), (entry) => Math.abs(unitsOf(entry)))}
      />
      <TotalsCard title={t('chartByUser')} totals={totalsBy(entries, ({ username }) => username, () => 1)} />
    </Page.Halves>
  );
};

const ActionBadge = ({ action }: { action: string }) => {
  const { t } = useAuditScreen();
  const text = t(`action.${action}`);
  if (action === 'stock.entry') return <SuccessBadge>{text}</SuccessBadge>;
  if (action === 'stock.waste') return <WarningBadge>{text}</WarningBadge>;
  return <NeutralBadge>{text}</NeutralBadge>;
};

const signed = (value: unknown): string => {
  if (typeof value !== 'number') return '—';
  return value > 0 ? `+${value}` : String(value);
};

const text = (value: unknown): string => (typeof value === 'string' && value ? value : '—');

const Table = () => {
  const { t, entries } = useAuditScreen();
  const { rows, ...paging } = usePagedRows(entries);
  if (entries.length === 0) return <InfoMessage>{t('noEntries')}</InfoMessage>;
  return (
    <>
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
          {rows.map((entry) => (
            <DataTable.Row key={entry.id}>
              <DataTable.CodeCell label={t('date')}>{formatDateTime(entry.createdAt)}</DataTable.CodeCell>
              <DataTable.Cell label={t('user')}>
                <UserLabel name={entry.username} />
              </DataTable.Cell>
              <DataTable.Cell label={t('action')}>
                <ActionBadge action={entry.action} />
              </DataTable.Cell>
              <DataTable.NumberCell label={t('quantity')}>{signed(entry.detail.quantity)}</DataTable.NumberCell>
              <DataTable.NumberCell label={t('balance')}>{typeof entry.detail.balanceAfter === 'number' ? entry.detail.balanceAfter : '—'}</DataTable.NumberCell>
              <DataTable.Cell label={t('reason')}>{text(entry.detail.reason)}</DataTable.Cell>
            </DataTable.Row>
          ))}
        </DataTable.Body>
      </DataTable.Root>
      <Paging t={t} {...paging} />
    </>
  );
};

export const AuditScreen = { Provider, Root, Header, Stats, Charts, Table };
