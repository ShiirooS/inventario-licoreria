'use client';

import { useRouter } from 'next/navigation';
import { loginMessages } from '@licoreria/core/i18n/login';
import { useTranslation } from '@licoreria/hooks/i18n/use-translation';
import { LoginScreen } from '@licoreria/ui-blocks/login/login-screen';

export const LoginFeature = () => {
  const { t } = useTranslation(loginMessages);
  const router = useRouter();

  return (
    <LoginScreen.Provider t={t} onSuccess={() => router.replace('/')}>
      <LoginScreen.Root>
        <LoginScreen.Header />
        <LoginScreen.Credentials />
      </LoginScreen.Root>
    </LoginScreen.Provider>
  );
};
