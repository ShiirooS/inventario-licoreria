'use client';

import { inventoryMessages } from '@licoreria/core/i18n/inventory';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { InventoryScreen } from '@licoreria/ui-blocks/inventory/inventory-screen';

export const InventoryFeature = () => {
  const { t } = useTranslation(inventoryMessages);

  return (
    <InventoryScreen.Provider t={t}>
      <InventoryScreen.Root>
        <InventoryScreen.Header />
        <InventoryScreen.Stats />
        <InventoryScreen.DetailDrawer>
          <InventoryScreen.AdjustmentForm />
          <InventoryScreen.Kardex />
        </InventoryScreen.DetailDrawer>
        <InventoryScreen.LowStockFilter />
        <InventoryScreen.StockTable />
      </InventoryScreen.Root>
    </InventoryScreen.Provider>
  );
};
