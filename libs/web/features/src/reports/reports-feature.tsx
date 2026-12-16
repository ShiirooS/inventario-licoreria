'use client';

import { reportsMessages } from '@licoreria/core/i18n/reports';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { Page } from '@licoreria/ui-compounds/page';
import { ReportsScreen } from '@licoreria/ui-blocks/reports/reports-screen';

export const ReportsFeature = () => {
  const { t } = useTranslation(reportsMessages);

  return (
    <ReportsScreen.Provider t={t}>
      <ReportsScreen.Root>
        <ReportsScreen.Header />
        <ReportsScreen.Stats />
        <ReportsScreen.TopProducts />
        <Page.Halves>
          <ReportsScreen.LowStock />
          <ReportsScreen.ExpiringLots />
        </Page.Halves>
      </ReportsScreen.Root>
    </ReportsScreen.Provider>
  );
};
