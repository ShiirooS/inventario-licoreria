'use client';

import { reportsMessages } from '@licoreria/core/i18n/reports';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { ReportsScreen } from '@licoreria/ui-blocks/reports/reports-screen';

export const ReportsFeature = () => {
  const { t } = useTranslation(reportsMessages);

  return (
    <ReportsScreen.Provider t={t}>
      <ReportsScreen.Root>
        <ReportsScreen.Header />
        <ReportsScreen.Stats />
        <ReportsScreen.Charts />
        <ReportsScreen.TopProducts />
        <ReportsScreen.LowStock />
        <ReportsScreen.ExpiringLots />
      </ReportsScreen.Root>
    </ReportsScreen.Provider>
  );
};
