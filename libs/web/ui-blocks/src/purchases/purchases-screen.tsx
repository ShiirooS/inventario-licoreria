import { createContext, useContext, useState, type ReactNode } from 'react';
import type { StockUnit } from '@licoreria/contracts/inventory';
import type { Product } from '@licoreria/contracts/catalog';
import type { Receipt, Supplier } from '@licoreria/contracts/purchases';
import type { Translate } from '@licoreria/core/i18n/translate';
import { formatDay, formatDateTime, formatMoney, parseMoney } from '@licoreria/core/format/format';
import { useActiveProducts, useCreateReceipt, useReceipts, useSuppliers } from '@licoreria/hooks/purchases/use-purchases';
import { usePagedRows } from '@licoreria/hooks/paging/use-paged-rows';
import { Card } from '@licoreria/ui-compounds/card';
import { DataTable } from '@licoreria/ui-compounds/data-table';
import { Form } from '@licoreria/ui-compounds/form';
import { Page } from '@licoreria/ui-compounds/page';
import { PrimaryButton } from '@licoreria/ui-primitives/buttons';
import { SelectField, TextField } from '@licoreria/ui-primitives/fields';
import { ErrorMessage, InfoMessage, SuccessMessage } from '@licoreria/ui-primitives/messages';
import { Paging } from '../paging/paging';

interface ReceiptFormValues {
  supplierId: string;
  productId: string;
  lotCode: string;
  quantity: string;
  unit: StockUnit;
  unitCost: string;
  expiresAt: string;
}

const emptyForm: ReceiptFormValues = {
  supplierId: '',
  productId: '',
  lotCode: '',
  quantity: '',
  unit: 'UNIT',
  unitCost: '',
  expiresAt: '',
};

interface PurchasesContextValue {
  t: Translate;
  form: ReceiptFormValues;
  update: <K extends keyof ReceiptFormValues>(key: K, value: ReceiptFormValues[K]) => void;
  submit: () => void;
  pending: boolean;
  saved: boolean;
  errorText: string | null;
  suppliers: Supplier[] | undefined;
  products: Product[] | undefined;
  receipts: Receipt[] | undefined;
  receiptsPending: boolean;
  receiptsFailed: boolean;
}

const PurchasesContext = createContext<PurchasesContextValue | null>(null);

const usePurchasesScreen = (): PurchasesContextValue => {
  const value = useContext(PurchasesContext);
  if (!value) throw new Error('PurchasesScreen pieces must be inside PurchasesScreen.Provider');
  return value;
};

const toRequest = (form: ReceiptFormValues, unitCostCents: number) => ({
  supplierId: form.supplierId,
  productId: form.productId,
  lotCode: form.lotCode.trim(),
  quantity: Number(form.quantity),
  unit: form.unit,
  unitCostCents,
  ...(form.expiresAt ? { expiresAt: `${form.expiresAt}T00:00:00.000Z` } : {}),
});

const isCompleteForm = (form: ReceiptFormValues): boolean =>
  Boolean(form.supplierId && form.productId && form.lotCode.trim()) &&
  Number.isInteger(Number(form.quantity)) &&
  Number(form.quantity) > 0;

interface ProviderProps {
  t: Translate;
  children: ReactNode;
}

const Provider = ({ t, children }: ProviderProps) => {
  const [form, setForm] = useState<ReceiptFormValues>(emptyForm);
  const [localError, setLocalError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const suppliers = useSuppliers();
  const products = useActiveProducts();
  const receipts = useReceipts();
  const create = useCreateReceipt();

  const update: PurchasesContextValue['update'] = (key, value) => {
    setSaved(false);
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const submit = () => {
    if (!isCompleteForm(form)) return setLocalError(t('required'));
    const unitCostCents = parseMoney(form.unitCost);
    if (unitCostCents === null) return setLocalError(t('invalidCost'));
    setLocalError(null);
    create.mutate(toRequest(form, unitCostCents), {
      onSuccess: () => {
        setForm(emptyForm);
        setSaved(true);
      },
    });
  };

  const serverError = create.error ? (create.error.status === 409 ? t('conflict') : create.error.message) : null;

  return (
    <PurchasesContext.Provider
      value={{
        t,
        form,
        update,
        submit,
        pending: create.isPending,
        saved,
        errorText: localError ?? serverError,
        suppliers: suppliers.data,
        products: products.data,
        receipts: receipts.data,
        receiptsPending: receipts.isPending,
        receiptsFailed: receipts.isError,
      }}
    >
      {children}
    </PurchasesContext.Provider>
  );
};

const Root = ({ children }: { children: ReactNode }) => (
  <Page.Root>
    <Page.Body>{children}</Page.Body>
  </Page.Root>
);

const Header = () => {
  const { t } = usePurchasesScreen();
  return (
    <Page.Header>
      <Page.Title>{t('title')}</Page.Title>
    </Page.Header>
  );
};

const ReceiptForm = () => {
  const { t, form, update, submit, pending, saved, errorText, suppliers, products } = usePurchasesScreen();
  return (
    <Card.Root>
      <Card.Title>{t('newReceipt')}</Card.Title>
      <Card.Body>
        <Form.Root label={t('newReceipt')} onSubmit={submit}>
          <Form.Fields>
            <SelectField label={t('supplier')} value={form.supplierId} onChange={(e) => update('supplierId', e.target.value)}>
              <option value="">—</option>
              {suppliers?.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </SelectField>
            <SelectField label={t('product')} value={form.productId} onChange={(e) => update('productId', e.target.value)}>
              <option value="">—</option>
              {products?.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </SelectField>
            <TextField label={t('lotCode')} required value={form.lotCode} onChange={(e) => update('lotCode', e.target.value)} />
            <TextField
              label={t('quantity')}
              type="number"
              min={1}
              required
              value={form.quantity}
              onChange={(e) => update('quantity', e.target.value)}
            />
            <SelectField label={t('unit')} value={form.unit} onChange={(e) => update('unit', e.target.value as StockUnit)}>
              <option value="UNIT">{t('unit.UNIT')}</option>
              <option value="CASE">{t('unit.CASE')}</option>
            </SelectField>
            <TextField label={t('unitCost')} inputMode="decimal" required value={form.unitCost} onChange={(e) => update('unitCost', e.target.value)} />
            <TextField label={t('expiresAt')} type="date" value={form.expiresAt} onChange={(e) => update('expiresAt', e.target.value)} />
            <Form.Actions>
              <PrimaryButton type="submit" disabled={pending}>
                {t(pending ? 'submitting' : 'submit')}
              </PrimaryButton>
            </Form.Actions>
          </Form.Fields>
          {errorText && <ErrorMessage>{errorText}</ErrorMessage>}
          {saved && <SuccessMessage>{t('saved')}</SuccessMessage>}
        </Form.Root>
      </Card.Body>
    </Card.Root>
  );
};

const ReceiptsTable = () => {
  const { t, receipts, receiptsPending, receiptsFailed } = usePurchasesScreen();
  const { rows, ...paging } = usePagedRows(receipts ?? []);
  return (
    <Card.Root>
      <Card.Title>{t('receiptsTitle')}</Card.Title>
      <Card.Body>
        {receiptsPending && <InfoMessage>{t('loading')}</InfoMessage>}
        {receiptsFailed && <ErrorMessage>{t('error')}</ErrorMessage>}
        {receipts && receipts.length === 0 && <InfoMessage>{t('noReceipts')}</InfoMessage>}
        {receipts && receipts.length > 0 && (
          <DataTable.Root label={t('receiptsTitle')}>
            <DataTable.Head>
              <DataTable.HeadCell>{t('receivedAt')}</DataTable.HeadCell>
              <DataTable.HeadCell>{t('supplier')}</DataTable.HeadCell>
              <DataTable.HeadCell>{t('product')}</DataTable.HeadCell>
              <DataTable.HeadCell>{t('lotCode')}</DataTable.HeadCell>
              <DataTable.NumberHeadCell>{t('quantity')}</DataTable.NumberHeadCell>
              <DataTable.NumberHeadCell>{t('remaining')}</DataTable.NumberHeadCell>
              <DataTable.NumberHeadCell>{t('unitCostCol')}</DataTable.NumberHeadCell>
              <DataTable.HeadCell>{t('expiresCol')}</DataTable.HeadCell>
            </DataTable.Head>
            <DataTable.Body>
              {rows.map((receipt) => (
                <DataTable.Row key={receipt.id}>
                  <DataTable.CodeCell label={t('receivedAt')}>{formatDateTime(receipt.receivedAt)}</DataTable.CodeCell>
                  <DataTable.Cell label={t('supplier')}>{receipt.supplierName}</DataTable.Cell>
                  <DataTable.Cell label={t('product')}>{receipt.productName}</DataTable.Cell>
                  <DataTable.CodeCell label={t('lotCode')}>{receipt.lotCode}</DataTable.CodeCell>
                  <DataTable.NumberCell label={t('quantity')}>{receipt.quantityReceived}</DataTable.NumberCell>
                  <DataTable.NumberCell label={t('remaining')}>{receipt.quantityRemaining}</DataTable.NumberCell>
                  <DataTable.NumberCell label={t('unitCostCol')}>{formatMoney(receipt.unitCostCents)}</DataTable.NumberCell>
                  <DataTable.CodeCell label={t('expiresCol')}>{formatDay(receipt.expiresAt)}</DataTable.CodeCell>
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

export const PurchasesScreen = { Provider, Root, Header, ReceiptForm, ReceiptsTable };
