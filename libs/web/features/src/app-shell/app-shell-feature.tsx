'use client';

import { useCallback, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { appShellMessages } from '@licoreria/core/i18n/app-shell';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { AppShell } from '@licoreria/ui-blocks/app-shell/app-shell';

export const AppShellFeature = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation(appShellMessages);
  const router = useRouter();
  const pathname = usePathname();
  const navigate = useCallback((href: string) => router.push(href), [router]);
  const signedOut = useCallback(() => router.replace('/login'), [router]);

  return (
    <AppShell.Provider t={t} pathname={pathname} onNavigate={navigate} onSignedOut={signedOut}>
      <AppShell.Root>
        <AppShell.Sidebar>
          <AppShell.Navigation />
          <AppShell.Account />
        </AppShell.Sidebar>
        <AppShell.Content>{children}</AppShell.Content>
      </AppShell.Root>
    </AppShell.Provider>
  );
};

export const LandingFeature = () => <AppShell.Landing />;
