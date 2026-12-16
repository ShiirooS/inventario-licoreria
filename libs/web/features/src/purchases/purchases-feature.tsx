'use client';

import { purchasesMessages } from '@licoreria/core/i18n/purchases';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { PurchasesScreen } from '@licoreria/ui-blocks/purchases/purchases-screen';

export const PurchasesFeature = () => {
  const { t } = useTranslation(purchasesMessages);

  return (
    <PurchasesScreen.Provider t={t}>
      <PurchasesScreen.Root>
        <PurchasesScreen.Header />
        <PurchasesScreen.Stats />
        <PurchasesScreen.ReceiptForm />
        <PurchasesScreen.ReceiptsTable />
      </PurchasesScreen.Root>
    </PurchasesScreen.Provider>
  );
};
