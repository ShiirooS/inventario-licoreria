import { createContext, useContext, type ReactNode } from 'react';
import type { ReportSummary } from '@licoreria/contracts/reports';
import type { Translate } from '@licoreria/core/i18n/translate';
import { formatDay, formatMoney } from '@licoreria/core/format/format';
import { useReportSummary } from '@licoreria/hooks/reports/use-reports';
import { usePagedRows } from '@licoreria/hooks/paging/use-paged-rows';
import { Card } from '@licoreria/ui-compounds/card';
import { DataTable } from '@licoreria/ui-compounds/data-table';
import { Page } from '@licoreria/ui-compounds/page';
import { Stat } from '@licoreria/ui-compounds/stat';
import { ErrorMessage, InfoMessage } from '@licoreria/ui-primitives/messages';
import { Paging } from '../paging/paging';

interface ReportsContextValue {
  t: Translate;
  summary: ReportSummary | undefined;
}

const ReportsContext = createContext<ReportsContextValue | null>(null);

const useReportsScreen = (): ReportsContextValue => {
  const value = useContext(ReportsContext);
  if (!value) throw new Error('ReportsScreen pieces must be inside ReportsScreen.Provider');
  return value;
};

interface ProviderProps {
  t: Translate;
  children: ReactNode;
}

const Provider = ({ t, children }: ProviderProps) => {
  const { data, isPending, isError } = useReportSummary();
  if (isPending) return <InfoMessage>{t('loading')}</InfoMessage>;
  if (isError || !data) return <ErrorMessage>{t('error')}</ErrorMessage>;
  return <ReportsContext.Provider value={{ t, summary: data }}>{children}</ReportsContext.Provider>;
};

const Root = ({ children }: { children: ReactNode }) => (
  <Page.Root>
    <Page.Body>{children}</Page.Body>
  </Page.Root>
);

const Header = () => {
  const { t } = useReportsScreen();
  return (
    <Page.Header>
      <Page.Title>{t('title')}</Page.Title>
    </Page.Header>
  );
};

const Stats = () => {
  const { t, summary } = useReportsScreen();
  if (!summary) return null;
  return (
    <Stat.Group>
      <Stat.Root>
        <Stat.Label>{t('salesToday')}</Stat.Label>
        <Stat.Value>{formatMoney(summary.salesTodayCents)}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Label>{t('salesCount')}</Stat.Label>
        <Stat.Value>{summary.salesTodayCount}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Label>{t('inventoryValue')}</Stat.Label>
        <Stat.Value>{formatMoney(summary.inventoryValueCents)}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Label>{t('lowStockCount')}</Stat.Label>
        <Stat.Value>{summary.lowStock.length}</Stat.Value>
      </Stat.Root>
    </Stat.Group>
  );
};

const TopProducts = () => {
  const { t, summary } = useReportsScreen();
  if (!summary) return null;
  return (
    <Card.Root>
      <Card.Title>{t('topProducts')}</Card.Title>
      <Card.Body>
        {summary.topProducts.length === 0 ? (
          <InfoMessage>{t('noTopProducts')}</InfoMessage>
        ) : (
          <DataTable.Root label={t('topProducts')}>
            <DataTable.Head>
              <DataTable.HeadCell>{t('product')}</DataTable.HeadCell>
              <DataTable.NumberHeadCell>{t('unitsSold')}</DataTable.NumberHeadCell>
              <DataTable.NumberHeadCell>{t('revenue')}</DataTable.NumberHeadCell>
            </DataTable.Head>
            <DataTable.Body>
              {summary.topProducts.map((row) => (
                <DataTable.Row key={row.productId}>
                  <DataTable.Cell label={t('product')}>{row.productName}</DataTable.Cell>
                  <DataTable.NumberCell label={t('unitsSold')}>{row.unitsSold}</DataTable.NumberCell>
                  <DataTable.NumberCell label={t('revenue')}>{formatMoney(row.revenueCents)}</DataTable.NumberCell>
                </DataTable.Row>
              ))}
            </DataTable.Body>
          </DataTable.Root>
        )}
      </Card.Body>
    </Card.Root>
  );
};

const LowStock = () => {
  const { t, summary } = useReportsScreen();
  const { rows, ...paging } = usePagedRows(summary?.lowStock ?? []);
  if (!summary) return null;
  return (
    <Card.Root>
      <Card.Title>{t('lowStock')}</Card.Title>
      <Card.Body>
        {summary.lowStock.length === 0 ? (
          <InfoMessage>{t('noLowStock')}</InfoMessage>
        ) : (
          <DataTable.Root label={t('lowStock')}>
            <DataTable.Head>
              <DataTable.HeadCell>{t('product')}</DataTable.HeadCell>
              <DataTable.NumberHeadCell>{t('stock')}</DataTable.NumberHeadCell>
              <DataTable.NumberHeadCell>{t('minStock')}</DataTable.NumberHeadCell>
            </DataTable.Head>
            <DataTable.Body>
              {rows.map((item) => (
                <DataTable.Row key={item.productId}>
                  <DataTable.Cell label={t('product')}>{item.productName}</DataTable.Cell>
                  <DataTable.NumberCell label={t('stock')}>{item.stock}</DataTable.NumberCell>
                  <DataTable.NumberCell label={t('minStock')}>{item.minStock}</DataTable.NumberCell>
                </DataTable.Row>
              ))}
            </DataTable.Body>
          </DataTable.Root>
        )}
        <Paging t={t} {...paging} />
      </Card.Body>
    </Card.Root>
  );
};

const ExpiringLots = () => {
  const { t, summary } = useReportsScreen();
  const { rows, ...paging } = usePagedRows(summary?.expiringLots ?? []);
  if (!summary) return null;
  return (
    <Card.Root>
      <Card.Title>{t('expiringLots')}</Card.Title>
      <Card.Body>
        {summary.expiringLots.length === 0 ? (
          <InfoMessage>{t('noExpiringLots')}</InfoMessage>
        ) : (
          <DataTable.Root label={t('expiringLots')}>
            <DataTable.Head>
              <DataTable.HeadCell>{t('product')}</DataTable.HeadCell>
              <DataTable.HeadCell>{t('lot')}</DataTable.HeadCell>
              <DataTable.NumberHeadCell>{t('quantity')}</DataTable.NumberHeadCell>
              <DataTable.NumberHeadCell>{t('expires')}</DataTable.NumberHeadCell>
            </DataTable.Head>
            <DataTable.Body>
              {rows.map((lot) => (
                <DataTable.Row key={`${lot.lotCode}-${lot.productName}`}>
                  <DataTable.Cell label={t('product')}>{lot.productName}</DataTable.Cell>
                  <DataTable.CodeCell label={t('lot')}>{lot.lotCode}</DataTable.CodeCell>
                  <DataTable.NumberCell label={t('quantity')}>{lot.quantityRemaining}</DataTable.NumberCell>
                  <DataTable.NumberCell label={t('expires')}>{formatDay(lot.expiresAt)}</DataTable.NumberCell>
                </DataTable.Row>
              ))}
            </DataTable.Body>
          </DataTable.Root>
        )}
        <Paging t={t} {...paging} />
      </Card.Body>
    </Card.Root>
  );
};

export const ReportsScreen = { Provider, Root, Header, Stats, TopProducts, LowStock, ExpiringLots };
