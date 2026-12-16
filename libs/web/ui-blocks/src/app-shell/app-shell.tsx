import { createContext, useContext, useEffect, type ReactNode } from 'react';
import type { SessionUser } from '@licoreria/contracts/auth';
import type { FlagMap } from '@licoreria/contracts/flags';
import { routeAccess, visibleNavigation } from '@licoreria/core/constants/navigation';
import type { Translate } from '@licoreria/core/i18n/translate';
import { useFlags, useLogout, useSession } from '@licoreria/hooks/session/use-session';
import { SecondaryButton } from '@licoreria/ui-primitives/buttons';
import { StringLights } from '@licoreria/ui-primitives/festive';
import { NavIcon } from '@licoreria/ui-primitives/nav-icon';
import { ErrorMessage, InfoMessage } from '@licoreria/ui-primitives/messages';

interface ShellContextValue {
  t: Translate;
  user: SessionUser;
  flags: FlagMap;
  pathname: string;
  onNavigate: (href: string) => void;
  logout: () => void;
}

const ShellContext = createContext<ShellContextValue | null>(null);

const useShell = (): ShellContextValue => {
  const value = useContext(ShellContext);
  if (!value) throw new Error('AppShell pieces must be inside AppShell.Provider');
  return value;
};

interface ProviderProps {
  t: Translate;
  pathname: string;
  onNavigate: (href: string) => void;
  onSignedOut: () => void;
  children: ReactNode;
}

const Provider = ({ t, pathname, onNavigate, onSignedOut, children }: ProviderProps) => {
  const session = useSession();
  const flags = useFlags();
  const { mutate: signOut } = useLogout();
  const failure = session.error ?? (flags.data ? null : flags.error);
  const signedOut = failure?.status === 401;

  useEffect(() => {
    if (signedOut) onSignedOut();
  }, [signedOut, onSignedOut]);

  if (failure && !signedOut) return <ErrorMessage>{failure.message}</ErrorMessage>;
  if (!session.data || !flags.data) return <InfoMessage>{t('loading')}</InfoMessage>;

  const logout = () => signOut(undefined, { onSettled: onSignedOut });
  return (
    <ShellContext.Provider value={{ t, pathname, onNavigate, logout, user: session.data, flags: flags.data }}>
      {children}
    </ShellContext.Provider>
  );
};

const Root = ({ children }: { children: ReactNode }) => <div className="shell">{children}</div>;

const Sidebar = ({ children }: { children: ReactNode }) => {
  const { t } = useShell();
  return (
    <aside className="sidebar">
      <StringLights />
      <strong className="brand">{t('brand')}</strong>
      {children}
    </aside>
  );
};

const Navigation = () => {
  const { t, user, flags, pathname, onNavigate } = useShell();
  return (
    <nav aria-label={t('navigation')}>
      {visibleNavigation(user.role, flags).map(({ href, labelKey }) => (
        <a
          key={href}
          href={href}
          aria-current={pathname.startsWith(href) ? 'page' : undefined}
          onClick={(event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            event.preventDefault();
            onNavigate(href);
          }}
        >
          <NavIcon href={href} />
          {t(labelKey)}
        </a>
      ))}
    </nav>
  );
};

const Account = () => {
  const { t, user, logout } = useShell();
  return (
    <div className="account">
      <span>{user.fullName}</span>
      <small>{t(`role.${user.role}`)}</small>
      <SecondaryButton onClick={logout}>{t('logout')}</SecondaryButton>
    </div>
  );
};

const Content = ({ children }: { children: ReactNode }) => {
  const { t, user, flags, pathname } = useShell();
  const access = routeAccess(pathname, user.role, flags);
  return <main className="content">{access === 'allowed' ? children : <InfoMessage>{t(access)}</InfoMessage>}</main>;
};

/** Sends the user to the first module they can use. */
const Landing = () => {
  const { t, user, flags, onNavigate } = useShell();
  const home = visibleNavigation(user.role, flags)[0]?.href;
  useEffect(() => {
    if (home) onNavigate(home);
  }, [home, onNavigate]);
  return <InfoMessage>{t(home ? 'loading' : 'moduleOff')}</InfoMessage>;
};

export const AppShell = { Provider, Root, Sidebar, Navigation, Account, Content, Landing };
