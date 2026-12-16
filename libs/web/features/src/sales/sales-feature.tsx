'use client';

import { salesMessages } from '@licoreria/core/i18n/sales';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { SalesScreen } from '@licoreria/ui-blocks/sales/sales-screen';

export const SalesFeature = () => {
  const { t } = useTranslation(salesMessages);

  return (
    <SalesScreen.Provider t={t}>
      <SalesScreen.Root>
        <SalesScreen.Header />
        <SalesScreen.ProductPicker />
        <SalesScreen.Cart />
        <SalesScreen.Receipt />
      </SalesScreen.Root>
    </SalesScreen.Provider>
  );
};
