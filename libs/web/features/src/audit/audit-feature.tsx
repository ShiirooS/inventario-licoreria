'use client';

import { auditMessages } from '@licoreria/core/i18n/audit';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { AuditScreen } from '@licoreria/ui-blocks/audit/audit-screen';

export const AuditFeature = () => {
  const { t } = useTranslation(auditMessages);

  return (
    <AuditScreen.Provider t={t}>
      <AuditScreen.Root>
        <AuditScreen.Header />
        <AuditScreen.Stats />
        <AuditScreen.Charts />
        <AuditScreen.Table />
      </AuditScreen.Root>
    </AuditScreen.Provider>
  );
};
