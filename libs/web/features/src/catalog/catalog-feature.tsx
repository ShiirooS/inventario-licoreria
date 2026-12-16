'use client';

import { catalogMessages } from '@licoreria/core/i18n/catalog';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { CatalogScreen } from '@licoreria/ui-blocks/catalog/catalog-screen';

export const CatalogFeature = () => {
  const { t } = useTranslation(catalogMessages);

  return (
    <CatalogScreen.Provider t={t}>
      <CatalogScreen.Root>
        <CatalogScreen.Header />
        <CatalogScreen.Filters />
        <CatalogScreen.Editor />
        <CatalogScreen.Table />
      </CatalogScreen.Root>
    </CatalogScreen.Provider>
  );
};
