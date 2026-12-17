import { createContext, Fragment, useContext, useState, type ReactNode } from 'react';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import type { ApiFailure } from '@licoreria/core/http/api-failure';
import { expiresSoon } from '@licoreria/core/format/expiry';
import { formatDateTime, formatDay } from '@licoreria/core/format/format';
import type { Translate } from '@licoreria/core/i18n/translate';
import { STOCK_UNITS, type CreateAdjustmentRequest, type StockItem, type StockMovement, type StockUnit } from '@licoreria/contracts/inventory';
import { useMovements, useCreateAdjustment, useStock } from '@licoreria/hooks/inventory/use-inventory';
import { usePagedRows } from '@licoreria/hooks/paging/use-paged-rows';
import { useSession } from '@licoreria/hooks/session/use-session';
import { Card } from '@licoreria/ui-compounds/card';
import { DataTable } from '@licoreria/ui-compounds/data-table';
import { Form } from '@licoreria/ui-compounds/form';
import { Drawer } from '@licoreria/ui-compounds/overlay';
import { Page } from '@licoreria/ui-compounds/page';
import { Stat } from '@licoreria/ui-compounds/stat';
import { SuccessBadge, WarningBadge } from '@licoreria/ui-primitives/badges';
import { PrimaryButton, RowButton } from '@licoreria/ui-primitives/buttons';
import { CheckboxField, SelectField, TextField } from '@licoreria/ui-primitives/fields';
import { LevelBar } from '@licoreria/ui-primitives/level-bar';
import { ProductLabel } from '@licoreria/ui-primitives/media';
import { ErrorMessage, InfoMessage, SuccessMessage } from '@licoreria/ui-primitives/messages';
import { Paging } from '../paging/paging';

type AdjustmentType = CreateAdjustmentRequest['type'];
const ADJUSTMENT_TYPES: readonly AdjustmentType[] = ['WASTE', 'ADJUSTMENT'];

interface InventoryContextValue {
  t: Translate;
  lowOnly: boolean;
  setLowOnly: (value: boolean) => void;
  stock: UseQueryResult<StockItem[], ApiFailure>;
  allStock: StockItem[] | undefined;
  selected: StockItem | null;
  detailOpen: boolean;
  closeDetail: () => void;
  select: (productId: string) => void;
  canAdjust: boolean;
  movements: UseQueryResult<StockMovement[], ApiFailure>;
  saveAdjustment: UseMutationResult<StockItem, ApiFailure, CreateAdjustmentRequest>;
}

const InventoryContext = createContext<InventoryContextValue | null>(null);

const useInventoryScreen = (): InventoryContextValue => {
  const value = useContext(InventoryContext);
  if (!value) throw new Error('InventoryScreen pieces must be inside InventoryScreen.Provider');
  return value;
};

interface ProviderProps {
  t: Translate;
  children: ReactNode;
}

const Provider = ({ t, children }: ProviderProps) => {
  const [lowOnly, setLowOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const session = useSession();
  const stock = useStock(lowOnly);
  const allStock = useStock(false).data;
  const selected = allStock?.find((item) => item.productId === selectedId) ?? null;
  const movements = useMovements(selected?.productId ?? null);
  const saveAdjustment = useCreateAdjustment();
  const role = session.data?.role;
  const canAdjust = role === 'ADMIN' || role === 'WAREHOUSE';

  const select = (productId: string) => {
    saveAdjustment.reset();
    setSelectedId(productId);
    setDetailOpen(true);
  };

  return (
    <InventoryContext.Provider
      value={{
        t,
        lowOnly,
        setLowOnly,
        stock,
        selected: canAdjust ? selected : null,
        detailOpen,
        closeDetail: () => setDetailOpen(false),
        allStock,
        select,
        canAdjust,
        movements,
        saveAdjustment,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
};

const Root = ({ children }: { children: ReactNode }) => <Page.Root>{children}</Page.Root>;

const Header = () => {
  const { t } = useInventoryScreen();
  return (
    <Page.Header>
      <Page.Title>{t('title')}</Page.Title>
    </Page.Header>
  );
};

const Stats = () => {
  const { t, allStock } = useInventoryScreen();
  if (!allStock) return null;
  return (
    <Stat.Group>
      <Stat.Root>
        <Stat.Mark name="box" />
        <Stat.Label>{t('statProducts')}</Stat.Label>
        <Stat.Value>{allStock.length}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Mark name="layers" />
        <Stat.Label>{t('statUnits')}</Stat.Label>
        <Stat.Value>{allStock.reduce((sum, { stock }) => sum + stock, 0)}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Mark name="alert" />
        <Stat.Label>{t('statLow')}</Stat.Label>
        <Stat.Value>{allStock.filter(({ low }) => low).length}</Stat.Value>
      </Stat.Root>
      <Stat.Root>
        <Stat.Mark name="calendar" />
        <Stat.Label>{t('statExpiring')}</Stat.Label>
        <Stat.Value>{allStock.filter(({ nextExpiry }) => expiresSoon(nextExpiry)).length}</Stat.Value>
      </Stat.Root>
    </Stat.Group>
  );
};

/** Everything about one product, in a panel beside the table. */
const DetailDrawer = ({ children }: { children: ReactNode }) => {
  const { t, selected, detailOpen, closeDetail } = useInventoryScreen();
  if (!selected) return null;
  return (
    <Drawer open={detailOpen} title={selected.productName} closeLabel={t('close')} onClose={closeDetail}>
      <Stat.Group>
        <Stat.Root>
          <Stat.Mark name="layers" />
          <Stat.Label>{t('stock')}</Stat.Label>
          <Stat.Value>{selected.stock}</Stat.Value>
        </Stat.Root>
        <Stat.Root>
          <Stat.Mark name="alert" />
          <Stat.Label>{t('minimum')}</Stat.Label>
          <Stat.Value>{selected.minStock}</Stat.Value>
        </Stat.Root>
        <Stat.Root>
          <Stat.Mark name="calendar" />
          <Stat.Label>{t('nextExpiry')}</Stat.Label>
          <Stat.Value>{formatDay(selected.nextExpiry)}</Stat.Value>
        </Stat.Root>
      </Stat.Group>
      <Fragment key={selected.productId}>{children}</Fragment>
    </Drawer>
  );
};

const LowStockFilter = () => {
  const { t, lowOnly, setLowOnly } = useInventoryScreen();
  return (
    <div className="toolbar">
      <CheckboxField
        label={t('lowOnly')}
        checked={lowOnly}
        onChange={(event) => setLowOnly(event.target.checked)}
      />
    </div>
  );
};

const StockRow = ({ item }: { item: StockItem }) => {
  const { t, canAdjust, select } = useInventoryScreen();
  return (
    <DataTable.Row>
      <DataTable.Cell label={t('product')}>
        <ProductLabel>{item.productName}</ProductLabel>
      </DataTable.Cell>
      <DataTable.NumberCell label={t('stock')}>{item.stock}</DataTable.NumberCell>
      <DataTable.NumberCell label={t('minimum')}>{item.minStock}</DataTable.NumberCell>
      <DataTable.Cell label={t('level')}>
        <LevelBar value={item.stock} minimum={item.minStock} label={`${item.stock} ${t('levelOf')} ${item.minStock}`} />
      </DataTable.Cell>
      <DataTable.CodeCell label={t('nextExpiry')}>{formatDay(item.nextExpiry)}</DataTable.CodeCell>
      <DataTable.Cell label={t('status')}>
        {item.low ? <WarningBadge>{t('lowStock')}</WarningBadge> : <SuccessBadge>{t('inStock')}</SuccessBadge>}
      </DataTable.Cell>
      {canAdjust && (
        <DataTable.Cell>
          <RowButton onClick={() => select(item.productId)}>{t('select')}</RowButton>
        </DataTable.Cell>
      )}
    </DataTable.Row>
  );
};

const StockTable = () => {
  const { t, stock, canAdjust } = useInventoryScreen();
  const { rows, ...paging } = usePagedRows(stock.data ?? []);
  if (stock.isPending) return <InfoMessage>{t('loading')}</InfoMessage>;
  if (stock.isError) return <ErrorMessage>{t('loadError')}</ErrorMessage>;
  if (stock.data.length === 0) return <InfoMessage>{t('empty')}</InfoMessage>;
  return (
    <>
      <DataTable.Root label={t('title')}>
        <DataTable.Head>
          <DataTable.HeadCell>{t('product')}</DataTable.HeadCell>
          <DataTable.NumberHeadCell>{t('stock')}</DataTable.NumberHeadCell>
          <DataTable.NumberHeadCell>{t('minimum')}</DataTable.NumberHeadCell>
          <DataTable.HeadCell>{t('level')}</DataTable.HeadCell>
        <DataTable.HeadCell>{t('nextExpiry')}</DataTable.HeadCell>
          <DataTable.HeadCell>{t('status')}</DataTable.HeadCell>
          {canAdjust && <DataTable.HeadCell />}
        </DataTable.Head>
        <DataTable.Body>
          {rows.map((item) => (
            <StockRow key={item.productId} item={item} />
          ))}
        </DataTable.Body>
      </DataTable.Root>
      <Paging t={t} {...paging} />
    </>
  );
};

const AdjustmentResult = () => {
  const { t, saveAdjustment } = useInventoryScreen();
  if (saveAdjustment.isError) return <ErrorMessage>{saveAdjustment.error.message || t('adjustmentFailed')}</ErrorMessage>;
  if (saveAdjustment.isSuccess) return <SuccessMessage>{t('adjustmentSaved')}</SuccessMessage>;
  return null;
};

const AdjustmentForm = () => {
  const { t, selected, canAdjust, saveAdjustment } = useInventoryScreen();
  const [type, setType] = useState<AdjustmentType>('WASTE');
  const [unit, setUnit] = useState<StockUnit>('UNIT');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  if (!canAdjust || !selected) return null;

  const submit = () =>
    saveAdjustment.mutate({
      productId: selected.productId,
      type,
      quantity: Number(quantity),
      unit,
      reason: reason.trim(),
    });

  return (
    <Card.Root>
      <Card.Title>{t('adjustmentTitle')}</Card.Title>
      <Card.Body>
        <Form.Root label={t('adjustmentTitle')} onSubmit={submit}>
          <Form.Fields>
            <SelectField label={t('adjustmentType')} value={type} onChange={(event) => setType(event.target.value as AdjustmentType)}>
              {ADJUSTMENT_TYPES.map((option) => (
                <option key={option} value={option}>
                  {t(`type.${option}`)}
                </option>
              ))}
            </SelectField>
            <TextField
              label={t('adjustmentQuantity')}
              type="number"
              step={1}
              required
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
            <SelectField label={t('unit')} value={unit} onChange={(event) => setUnit(event.target.value as StockUnit)}>
              {STOCK_UNITS.map((option) => (
                <option key={option} value={option}>
                  {t(`unit.${option}`)}
                </option>
              ))}
            </SelectField>
            <TextField label={t('reason')} required value={reason} onChange={(event) => setReason(event.target.value)} />
            <Form.Actions>
              <PrimaryButton type="submit" disabled={saveAdjustment.isPending}>
                {t(saveAdjustment.isPending ? 'submittingAdjustment' : 'submitAdjustment')}
              </PrimaryButton>
            </Form.Actions>
          </Form.Fields>
          <AdjustmentResult />
        </Form.Root>
      </Card.Body>
    </Card.Root>
  );
};

const MovementRow = ({ movement }: { movement: StockMovement }) => {
  const { t } = useInventoryScreen();
  return (
    <DataTable.Row>
      <DataTable.Cell label={t('kardexDate')}>{formatDateTime(movement.createdAt)}</DataTable.Cell>
      <DataTable.Cell label={t('kardexType')}>{t(`type.${movement.type}`)}</DataTable.Cell>
      <DataTable.CodeCell label={t('lot')}>{movement.lotCode}</DataTable.CodeCell>
      <DataTable.NumberCell label={t('kardexQuantity')}>{movement.quantity > 0 ? `+${movement.quantity}` : movement.quantity}</DataTable.NumberCell>
      <DataTable.NumberCell label={t('balance')}>{movement.balanceAfter}</DataTable.NumberCell>
      <DataTable.Cell label={t('user')}>{movement.username}</DataTable.Cell>
      <DataTable.Cell label={t('kardexReason')}>{movement.reason ?? '—'}</DataTable.Cell>
    </DataTable.Row>
  );
};

const KardexTable = ({ movements }: { movements: StockMovement[] }) => {
  const { t } = useInventoryScreen();
  const { rows, ...paging } = usePagedRows(movements);
  return (
    <>
      <DataTable.Root label={t('kardexTitle')}>
        <DataTable.Head>
          <DataTable.HeadCell>{t('kardexDate')}</DataTable.HeadCell>
          <DataTable.HeadCell>{t('kardexType')}</DataTable.HeadCell>
          <DataTable.HeadCell>{t('lot')}</DataTable.HeadCell>
          <DataTable.NumberHeadCell>{t('kardexQuantity')}</DataTable.NumberHeadCell>
          <DataTable.NumberHeadCell>{t('balance')}</DataTable.NumberHeadCell>
          <DataTable.HeadCell>{t('user')}</DataTable.HeadCell>
          <DataTable.HeadCell>{t('kardexReason')}</DataTable.HeadCell>
        </DataTable.Head>
        <DataTable.Body>
          {rows.map((movement) => (
            <MovementRow key={movement.id} movement={movement} />
          ))}
        </DataTable.Body>
      </DataTable.Root>
      <Paging t={t} {...paging} />
    </>
  );
};

const Kardex = () => {
  const { t, selected, canAdjust, movements } = useInventoryScreen();
  if (!canAdjust || !selected) return null;
  let body: ReactNode;
  if (movements.isPending) body = <InfoMessage>{t('loading')}</InfoMessage>;
  else if (movements.isError) body = <ErrorMessage>{t('kardexError')}</ErrorMessage>;
  else if (movements.data.length === 0) body = <InfoMessage>{t('kardexEmpty')}</InfoMessage>;
  else body = <KardexTable key={selected.productId} movements={movements.data} />;
  return (
    <Card.Root>
      <Card.Title>{t('kardexTitle')}</Card.Title>
      <Card.Body>{body}</Card.Body>
    </Card.Root>
  );
};

export const InventoryScreen = { Provider, Root, Header, Stats, DetailDrawer, LowStockFilter, StockTable, AdjustmentForm, Kardex };
