import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { PAYMENT_METHODS, type PaymentMethod, type Sale } from '@licoreria/contracts/sales';
import type { Product } from '@licoreria/contracts/catalog';
import type { Translate } from '@licoreria/core/i18n/translate';
import { formatMoney } from '@licoreria/core/format/format';
import type { CartLine, CartTotals } from '@licoreria/core/stores/cart-store';
import { useCart } from '@licoreria/hooks/adapters/use-cart';
import { useCreateSale, useProductSearch } from '@licoreria/hooks/sales/use-sales';
import { Card } from '@licoreria/ui-compounds/card';
import { DataTable } from '@licoreria/ui-compounds/data-table';
import { Form } from '@licoreria/ui-compounds/form';
import { Page } from '@licoreria/ui-compounds/page';
import { PrimaryButton, SecondaryButton } from '@licoreria/ui-primitives/buttons';
import { CheckboxField, SelectField, TextField } from '@licoreria/ui-primitives/fields';
import { ErrorMessage, InfoMessage } from '@licoreria/ui-primitives/messages';

interface SalesContextValue {
  t: Translate;
  draft: string;
  setDraft: (value: string) => void;
  submitSearch: () => void;
  results: Product[];
  searching: boolean;
  searchFailed: boolean;
  add: (product: Product) => void;
  lines: CartLine[];
  totals: CartTotals;
  hasAlcohol: boolean;
  setQuantity: (productId: string, quantity: number) => void;
  paymentMethod: PaymentMethod;
  setPaymentMethod: (method: PaymentMethod) => void;
  ageConfirmed: boolean;
  setAgeConfirmed: (value: boolean) => void;
  canCharge: boolean;
  charge: () => void;
  pending: boolean;
  errorMessage: string | null;
  receipt: Sale | null;
  closeReceipt: () => void;
}

const SalesContext = createContext<SalesContextValue | null>(null);

const useSales = (): SalesContextValue => {
  const value = useContext(SalesContext);
  if (!value) throw new Error('SalesScreen pieces must be inside SalesScreen.Provider');
  return value;
};

interface ProviderProps {
  t: Translate;
  children: ReactNode;
}

const Provider = ({ t, children }: ProviderProps) => {
  const [draft, setDraft] = useState('');
  const [term, setTerm] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const { lines, totals, hasAlcohol, add, setQuantity, clear } = useCart();
  const search = useProductSearch(term);
  const createSale = useCreateSale();
  const cartEmpty = lines.length === 0;

  useEffect(() => {
    if (cartEmpty) setAgeConfirmed(false);
  }, [cartEmpty]);

  const canCharge = !cartEmpty && !createSale.isPending && (!hasAlcohol || ageConfirmed);

  const charge = () => {
    if (!canCharge) return;
    createSale.mutate(
      {
        items: lines.map(({ product, quantity }) => ({ productId: product.id, quantity })),
        paymentMethod,
        ageConfirmed: hasAlcohol && ageConfirmed,
      },
      {
        onSuccess: (sale) => {
          clear();
          setAgeConfirmed(false);
          setReceipt(sale);
        },
      },
    );
  };

  return (
    <SalesContext.Provider
      value={{
        t,
        draft,
        setDraft,
        submitSearch: () => setTerm(draft.trim()),
        results: search.data?.items ?? [],
        searching: search.isFetching,
        searchFailed: search.isError,
        add,
        lines,
        totals,
        hasAlcohol,
        setQuantity,
        paymentMethod,
        setPaymentMethod,
        ageConfirmed,
        setAgeConfirmed,
        canCharge,
        charge,
        pending: createSale.isPending,
        errorMessage: createSale.error ? createSale.error.message : null,
        receipt,
        closeReceipt: () => setReceipt(null),
      }}
    >
      {children}
    </SalesContext.Provider>
  );
};

const Root = ({ children }: { children: ReactNode }) => <Page.Root>{children}</Page.Root>;

const Header = () => {
  const { t } = useSales();
  return (
    <Page.Header>
      <Page.Title>{t('title')}</Page.Title>
    </Page.Header>
  );
};

const ProductPicker = () => {
  const { t, draft, setDraft, submitSearch, results, searching, searchFailed, add } = useSales();
  return (
    <Card.Root>
      <Card.Title>{t('products')}</Card.Title>
      <Card.Body>
        <Form.Root label={t('search')} onSubmit={submitSearch}>
          <TextField label={t('search')} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <Form.Actions>
            <PrimaryButton type="submit">{t('searchSubmit')}</PrimaryButton>
          </Form.Actions>
        </Form.Root>
        {searching && <InfoMessage>{t('searching')}</InfoMessage>}
        {searchFailed && <ErrorMessage>{t('searchFailed')}</ErrorMessage>}
        {!searching && !searchFailed && results.length === 0 && <InfoMessage>{t('noResults')}</InfoMessage>}
        {results.length > 0 && (
          <DataTable.Root label={t('products')}>
            <DataTable.Head>
              <DataTable.HeadCell>{t('productName')}</DataTable.HeadCell>
              <DataTable.HeadCell>{t('barcode')}</DataTable.HeadCell>
              <DataTable.NumberHeadCell>{t('price')}</DataTable.NumberHeadCell>
              <DataTable.HeadCell />
            </DataTable.Head>
            <DataTable.Body>
              {results.map((product) => (
                <DataTable.Row key={product.id}>
                  <DataTable.Cell>{product.name}</DataTable.Cell>
                  <DataTable.Cell>{product.barcode}</DataTable.Cell>
                  <DataTable.NumberCell>{formatMoney(product.priceCents)}</DataTable.NumberCell>
                  <DataTable.Cell>
                    <SecondaryButton onClick={() => add(product)}>{t('add')}</SecondaryButton>
                  </DataTable.Cell>
                </DataTable.Row>
              ))}
            </DataTable.Body>
          </DataTable.Root>
        )}
      </Card.Body>
    </Card.Root>
  );
};

const Cart = () => {
  const { t, lines, totals, hasAlcohol, setQuantity, paymentMethod, setPaymentMethod, ageConfirmed, setAgeConfirmed, canCharge, charge, pending, errorMessage } = useSales();
  return (
    <Card.Root>
      <Card.Title>{t('cart')}</Card.Title>
      <Card.Body>
        {lines.length === 0 && <InfoMessage>{t('empty')}</InfoMessage>}
        {lines.length > 0 && (
          <DataTable.Root label={t('cart')}>
            <DataTable.Head>
              <DataTable.HeadCell>{t('productName')}</DataTable.HeadCell>
              <DataTable.HeadCell>{t('quantity')}</DataTable.HeadCell>
              <DataTable.NumberHeadCell>{t('amount')}</DataTable.NumberHeadCell>
              <DataTable.HeadCell />
            </DataTable.Head>
            <DataTable.Body>
              {lines.map(({ product, quantity }) => (
                <DataTable.Row key={product.id}>
                  <DataTable.Cell>{product.name}</DataTable.Cell>
                  <DataTable.Cell>
                    <TextField
                      label={t('quantity')}
                      type="number"
                      min={0}
                      value={quantity}
                      onChange={(event) => setQuantity(product.id, Number(event.target.value))}
                    />
                  </DataTable.Cell>
                  <DataTable.NumberCell>{formatMoney(product.priceCents * quantity)}</DataTable.NumberCell>
                  <DataTable.Cell>
                    <SecondaryButton onClick={() => setQuantity(product.id, 0)}>{t('remove')}</SecondaryButton>
                  </DataTable.Cell>
                </DataTable.Row>
              ))}
            </DataTable.Body>
          </DataTable.Root>
        )}
        <dl>
          <dt>{t('subtotal')}</dt>
          <dd>{formatMoney(totals.subtotalCents)}</dd>
          <dt>{t('tax')}</dt>
          <dd>{formatMoney(totals.taxCents)}</dd>
          <dt>{t('total')}</dt>
          <dd>{formatMoney(totals.totalCents)}</dd>
        </dl>
        <Form.Root label={t('cart')} onSubmit={charge}>
          <SelectField
            label={t('paymentMethod')}
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {t(method)}
              </option>
            ))}
          </SelectField>
          {hasAlcohol && (
            <CheckboxField
              label={t('ageConfirmation')}
              checked={ageConfirmed}
              onChange={(event) => setAgeConfirmed(event.target.checked)}
            />
          )}
          {errorMessage && <ErrorMessage>{errorMessage}</ErrorMessage>}
          <Form.Actions>
            <PrimaryButton type="submit" disabled={!canCharge}>
              {t(pending ? 'charging' : 'charge')}
            </PrimaryButton>
          </Form.Actions>
        </Form.Root>
      </Card.Body>
    </Card.Root>
  );
};

const Receipt = () => {
  const { t, receipt, closeReceipt } = useSales();
  if (!receipt) return null;
  return (
    <Card.Root>
      <Card.Title>{t('receiptTitle')}</Card.Title>
      <Card.Body>
        <p>
          {t('receiptNumber')} {receipt.number}
        </p>
        <ul>
          {receipt.items.map((item) => (
            <li key={item.productId}>
              {item.productName} x{item.quantity} — {formatMoney(item.subtotalCents + item.taxCents)}
            </li>
          ))}
        </ul>
        <p>
          {t('total')}: {formatMoney(receipt.totalCents)}
        </p>
        <SecondaryButton onClick={closeReceipt}>{t('newSale')}</SecondaryButton>
      </Card.Body>
    </Card.Root>
  );
};

export const SalesScreen = { Provider, Root, Header, ProductPicker, Cart, Receipt };
