import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { CreateProductRequest, Category, Product } from '@licoreria/contracts/catalog';
import type { Translate } from '@licoreria/core/i18n/translate';
import { PAGE_SIZE } from '@licoreria/core/constants/paging';
import { formatMoney, parseMoney } from '@licoreria/core/format/format';
import { useSession } from '@licoreria/hooks/session/use-session';
import {
  useCategories,
  useCreateProduct,
  useDeactivateProduct,
  useProducts,
  useUpdateProduct,
} from '@licoreria/hooks/catalog/use-catalog';
import { Modal } from '@licoreria/ui-compounds/overlay';
import { ProductPreview } from '@licoreria/ui-compounds/product-preview';
import { SearchBar } from '@licoreria/ui-compounds/search-bar';
import { NeutralBadge } from '@licoreria/ui-primitives/badges';
import { DataTable } from '@licoreria/ui-compounds/data-table';
import { Form } from '@licoreria/ui-compounds/form';
import { PrimaryButton, RowButton, RowDangerButton, SecondaryButton } from '@licoreria/ui-primitives/buttons';
import { PictureLabel } from '@licoreria/ui-primitives/media';
import { ProductImage } from '@licoreria/ui-primitives/product-image';
import { SelectField, TextField } from '@licoreria/ui-primitives/fields';
import { ErrorMessage, InfoMessage } from '@licoreria/ui-primitives/messages';
import { Paging } from '../paging/paging';


type DraftKey = 'barcode' | 'name' | 'categoryId' | 'volumeMl' | 'abv' | 'price' | 'taxRate' | 'unitsPerCase' | 'minStock';
type Draft = Record<DraftKey, string>;

const emptyDraft: Draft = {
  barcode: '',
  name: '',
  categoryId: '',
  volumeMl: '',
  abv: '',
  price: '',
  taxRate: '7',
  unitsPerCase: '1',
  minStock: '0',
};

interface NumberField {
  key: DraftKey;
  labelKey: string;
}

const DETAIL_FIELDS: readonly NumberField[] = [
  { key: 'volumeMl', labelKey: 'fieldVolume' },
  { key: 'abv', labelKey: 'fieldAbv' },
  { key: 'price', labelKey: 'fieldPrice' },
];

const STOCK_FIELDS: readonly NumberField[] = [
  { key: 'taxRate', labelKey: 'fieldTax' },
  { key: 'unitsPerCase', labelKey: 'fieldUnits' },
  { key: 'minStock', labelKey: 'fieldMinStock' },
];

const toDraft = (product: Product): Draft => ({
  barcode: product.barcode,
  name: product.name,
  categoryId: product.category.id,
  volumeMl: String(product.volumeMl),
  abv: String(product.abv),
  price: (product.priceCents / 100).toFixed(2),
  taxRate: String(product.taxRate),
  unitsPerCase: String(product.unitsPerCase),
  minStock: String(product.minStock),
});

const toBody = (draft: Draft, priceCents: number): CreateProductRequest => ({
  barcode: draft.barcode.trim(),
  name: draft.name.trim(),
  categoryId: draft.categoryId,
  volumeMl: Number(draft.volumeMl),
  abv: Number(draft.abv),
  priceCents,
  taxRate: Number(draft.taxRate),
  unitsPerCase: Number(draft.unitsPerCase),
  minStock: Number(draft.minStock),
});

interface CatalogContextValue {
  t: Translate;
  isAdmin: boolean;
  search: string;
  setSearch: (value: string) => void;
  submitSearch: () => void;
  loading: boolean;
  failed: boolean;
  items: Product[];
  page: number;
  pageCount: number;
  previous: () => void;
  next: () => void;
  confirmingId: string | null;
  askDeactivate: (id: string) => void;
  cancelDeactivate: () => void;
  confirmDeactivate: (id: string) => void;
  deactivating: boolean;
  deactivateError: string | null;
  editing: Product | 'new' | null;
  draft: Draft;
  setField: (key: DraftKey, value: string) => void;
  categories: Category[];
  openCreate: () => void;
  openEdit: (product: Product) => void;
  closeEditor: () => void;
  save: () => void;
  saving: boolean;
  saveError: string | null;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

const useCatalogScreen = (): CatalogContextValue => {
  const value = useContext(CatalogContext);
  if (!value) throw new Error('CatalogScreen pieces must be inside CatalogScreen.Provider');
  return value;
};

interface ProviderProps {
  t: Translate;
  children: ReactNode;
}

const Provider = ({ t, children }: ProviderProps) => {
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [priceInvalid, setPriceInvalid] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const isAdmin = useSession().data?.role === 'ADMIN';
  const products = useProducts({ search: appliedSearch || undefined, page, pageSize: PAGE_SIZE });
  const categories = useCategories();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const deactivate = useDeactivateProduct();

  const pageCount = Math.max(1, Math.ceil((products.data?.total ?? 0) / PAGE_SIZE));

  const total = products.data?.total;
  useEffect(() => {
    if (total !== undefined) setPage((current) => Math.min(current, pageCount));
  }, [total, pageCount]);

  const submitSearch = () => {
    setAppliedSearch(search.trim());
    setPage(1);
  };
  const previous = () => setPage((current) => Math.max(1, current - 1));
  const next = () => setPage((current) => Math.min(pageCount, current + 1));

  const askDeactivate = (id: string) => {
    deactivate.reset();
    setConfirmingId(id);
  };
  const cancelDeactivate = () => setConfirmingId(null);
  const confirmDeactivate = (id: string) =>
    deactivate.mutate(id, { onSuccess: () => setConfirmingId(null) });

  const closeEditor = () => setEditing(null);
  const openCreate = () => {
    create.reset();
    update.reset();
    setDraft(emptyDraft);
    setPriceInvalid(false);
    setEditing('new');
  };
  const openEdit = (product: Product) => {
    create.reset();
    update.reset();
    setDraft(toDraft(product));
    setPriceInvalid(false);
    setEditing(product);
  };
  const setField = (key: DraftKey, value: string) => setDraft((current) => ({ ...current, [key]: value }));

  const save = () => {
    const priceCents = parseMoney(draft.price);
    setPriceInvalid(priceCents === null);
    if (priceCents === null || editing === null) return;
    const body = toBody(draft, priceCents);
    if (editing === 'new') create.mutate(body, { onSuccess: closeEditor });
    else update.mutate({ id: editing.id, body }, { onSuccess: closeEditor });
  };

  const saveFailure = create.error ?? update.error;

  return (
    <CatalogContext.Provider
      value={{
        t,
        isAdmin,
        search,
        setSearch,
        submitSearch,
        loading: products.isPending,
        failed: products.isError,
        items: products.data?.items ?? [],
        page,
        pageCount,
        previous,
        next,
        confirmingId,
        askDeactivate,
        cancelDeactivate,
        confirmDeactivate,
        deactivating: deactivate.isPending,
        deactivateError: deactivate.error?.message ?? null,
        editing,
        draft,
        setField,
        categories: categories.data ?? [],
        openCreate,
        openEdit,
        closeEditor,
        save,
        saving: create.isPending || update.isPending,
        saveError: priceInvalid ? t('invalidPrice') : (saveFailure?.message ?? null),
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
};

const Root = ({ children }: { children: ReactNode }) => <div className="page">{children}</div>;

const Header = () => {
  const { t, isAdmin, openCreate } = useCatalogScreen();
  return (
    <div className="page-header">
      <h1>{t('title')}</h1>
      {isAdmin && <PrimaryButton onClick={openCreate}>{t('newProduct')}</PrimaryButton>}
    </div>
  );
};

const Filters = () => {
  const { t, search, setSearch, submitSearch } = useCatalogScreen();
  return (
    <SearchBar
      label={t('search')}
      submitLabel={t('searchSubmit')}
      value={search}
      onChange={setSearch}
      onSubmit={submitSearch}
    />
  );
};

const RowActions = ({ product }: { product: Product }) => {
  const { t, confirmingId, askDeactivate, cancelDeactivate, confirmDeactivate, deactivating, openEdit } =
    useCatalogScreen();
  if (confirmingId === product.id) {
    return (
      <>
        <RowDangerButton disabled={deactivating} onClick={() => confirmDeactivate(product.id)}>
          {t('confirmDeactivate')}
        </RowDangerButton>
        <RowButton onClick={cancelDeactivate}>{t('cancel')}</RowButton>
      </>
    );
  }
  return (
    <>
      <RowButton onClick={() => openEdit(product)}>{t('edit')}</RowButton>
      <RowDangerButton onClick={() => askDeactivate(product.id)}>{t('deactivate')}</RowDangerButton>
    </>
  );
};

const Table = () => {
  const { t, isAdmin, loading, failed, items, deactivateError, page, pageCount, previous, next } = useCatalogScreen();
  if (loading) return <InfoMessage>{t('loading')}</InfoMessage>;
  if (failed) return <ErrorMessage>{t('error')}</ErrorMessage>;
  if (items.length === 0) return <InfoMessage>{t('empty')}</InfoMessage>;
  return (
    <>
      {deactivateError && <ErrorMessage>{deactivateError}</ErrorMessage>}
      <DataTable.Root label={t('tableLabel')}>
        <DataTable.Head>
          <DataTable.HeadCell>{t('colName')}</DataTable.HeadCell>
          <DataTable.HeadCell>{t('colBarcode')}</DataTable.HeadCell>
          <DataTable.HeadCell>{t('colCategory')}</DataTable.HeadCell>
          <DataTable.NumberHeadCell>{t('colVolume')}</DataTable.NumberHeadCell>
          <DataTable.NumberHeadCell>{t('colAbv')}</DataTable.NumberHeadCell>
          <DataTable.NumberHeadCell>{t('colPrice')}</DataTable.NumberHeadCell>
          <DataTable.NumberHeadCell>{t('colTax')}</DataTable.NumberHeadCell>
          {isAdmin && <DataTable.NumberHeadCell>{t('colActions')}</DataTable.NumberHeadCell>}
        </DataTable.Head>
        <DataTable.Body>
          {items.map((product) => (
            <DataTable.Row key={product.id}>
              <DataTable.Cell label={t('colName')}>
                <PictureLabel picture={<ProductImage name={product.name} category={product.category.name} />}>
                  {product.name}
                </PictureLabel>
              </DataTable.Cell>
              <DataTable.CodeCell label={t('colBarcode')}>{product.barcode}</DataTable.CodeCell>
              <DataTable.Cell label={t('colCategory')}>
                <NeutralBadge>{product.category.name}</NeutralBadge>
              </DataTable.Cell>
              <DataTable.NumberCell label={t('colVolume')}>{product.volumeMl}</DataTable.NumberCell>
              <DataTable.NumberCell label={t('colAbv')}>{product.abv}</DataTable.NumberCell>
              <DataTable.NumberCell label={t('colPrice')}>{formatMoney(product.priceCents)}</DataTable.NumberCell>
              <DataTable.NumberCell label={t('colTax')}>{`${product.taxRate} %`}</DataTable.NumberCell>
              {isAdmin && (
                <DataTable.Cell>
                  <RowActions product={product} />
                </DataTable.Cell>
              )}
            </DataTable.Row>
          ))}
        </DataTable.Body>
      </DataTable.Root>
      <Paging t={t} page={page} pageCount={pageCount} previous={previous} next={next} />
    </>
  );
};

const NumberFields = ({ fields }: { fields: readonly NumberField[] }) => {
  const { t, draft, setField } = useCatalogScreen();
  return fields.map(({ key, labelKey }) => (
    <TextField
      key={key}
      label={t(labelKey)}
      required
      type={key === 'price' ? 'text' : 'number'}
      min={key === 'price' ? undefined : 0}
      step={key === 'abv' ? 'any' : undefined}
      inputMode={key === 'price' ? 'decimal' : undefined}
      value={draft[key]}
      onChange={(event) => setField(key, event.target.value)}
    />
  ));
};

const Preview = () => {
  const { t, draft, categories } = useCatalogScreen();
  const category = categories.find(({ id }) => id === draft.categoryId)?.name;
  return (
    <ProductPreview
      image={<ProductImage name={draft.name.trim()} category={category ?? ''} />}
      name={draft.name.trim() || t('previewName')}
      category={category ?? t('previewCategory')}
      detail={`${draft.volumeMl || 0} ml · ${draft.abv || 0} %`}
      price={formatMoney(parseMoney(draft.price) ?? 0)}
    />
  );
};

const Editor = () => {
  const { t, isAdmin, editing, draft, setField, categories, save, closeEditor, saving, saveError } =
    useCatalogScreen();
  const title = t(editing === 'new' ? 'editorCreate' : 'editorEdit');
  return (
    <Modal open={isAdmin && editing !== null} title={title} closeLabel={t('close')} onClose={closeEditor}>
      <Preview />
      <Form.Root label={title} onSubmit={save}>
        <Form.Section title={t('sectionProduct')}>
          <TextField
            label={t('fieldName')}
            required
            value={draft.name}
            onChange={(event) => setField('name', event.target.value)}
          />
          <TextField
            label={t('fieldBarcode')}
            required
            value={draft.barcode}
            onChange={(event) => setField('barcode', event.target.value)}
          />
          <SelectField
            label={t('fieldCategory')}
            required
            value={draft.categoryId}
            onChange={(event) => setField('categoryId', event.target.value)}
          >
            <option value="">{t('chooseCategory')}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </SelectField>
        </Form.Section>
        <Form.Section title={t('sectionDetails')}>
          <NumberFields fields={DETAIL_FIELDS} />
        </Form.Section>
        <Form.Section title={t('sectionStock')}>
          <NumberFields fields={STOCK_FIELDS} />
        </Form.Section>
        {saveError && <ErrorMessage>{saveError}</ErrorMessage>}
        <Form.Actions>
          <PrimaryButton type="submit" disabled={saving}>
            {t(saving ? 'saving' : 'save')}
          </PrimaryButton>
          <SecondaryButton onClick={closeEditor}>{t('cancel')}</SecondaryButton>
        </Form.Actions>
      </Form.Root>
    </Modal>
  );
};

export const CatalogScreen = { Provider, Root, Header, Filters, Table, Editor };
