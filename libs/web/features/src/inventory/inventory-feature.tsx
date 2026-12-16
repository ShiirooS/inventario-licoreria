'use client';

import { inventoryMessages } from '@licoreria/core/i18n/inventory';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { Page } from '@licoreria/ui-compounds/page';
import { InventoryScreen } from '@licoreria/ui-blocks/inventory/inventory-screen';

export const InventoryFeature = () => {
  const { t } = useTranslation(inventoryMessages);

  return (
    <InventoryScreen.Provider t={t}>
      <InventoryScreen.Root>
        <InventoryScreen.Header />
        <Page.Columns>
          <InventoryScreen.Kardex />
          <InventoryScreen.AdjustmentForm />
        </Page.Columns>
        <InventoryScreen.LowStockFilter />
        <InventoryScreen.StockTable />
      </InventoryScreen.Root>
    </InventoryScreen.Provider>
  );
};
