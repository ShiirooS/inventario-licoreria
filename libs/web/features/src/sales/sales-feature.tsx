'use client';

import { salesMessages } from '@licoreria/core/i18n/sales';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { Page } from '@licoreria/ui-compounds/page';
import { SalesScreen } from '@licoreria/ui-blocks/sales/sales-screen';

export const SalesFeature = () => {
  const { t } = useTranslation(salesMessages);

  return (
    <SalesScreen.Provider t={t}>
      <SalesScreen.Root>
        <SalesScreen.Header />
        <Page.Columns>
          <SalesScreen.ProductPicker />
          <Page.Side>
            <SalesScreen.Receipt />
            <SalesScreen.Cart />
          </Page.Side>
        </Page.Columns>
      </SalesScreen.Root>
    </SalesScreen.Provider>
  );
};
