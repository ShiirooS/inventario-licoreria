import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import type { SessionUser } from '@licoreria/contracts/auth';
import type { FlagMap } from '@licoreria/contracts/flags';
import { routeAccess, visibleNavigation } from '@licoreria/core/constants/navigation';
import type { Translate } from '@licoreria/core/i18n/translate';
import { useSidebar } from '@licoreria/hooks/adapters/use-sidebar';
import { useFlags, useLogout, useSession } from '@licoreria/hooks/session/use-session';
import { SecondaryButton } from '@licoreria/ui-primitives/buttons';
import { StringLights } from '@licoreria/ui-primitives/festive';
import { MenuButton } from '@licoreria/ui-primitives/menu-button';
import { NavIcon } from '@licoreria/ui-primitives/nav-icon';
import { ErrorMessage, InfoMessage } from '@licoreria/ui-primitives/messages';

interface ShellContextValue {
  t: Translate;
  user: SessionUser;
  flags: FlagMap;
  pathname: string;
  onNavigate: (href: string) => void;
  logout: () => void;
  sidebarOpen: boolean;
  toggleSidebar: () => void;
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
  const sidebar = useSidebar();
  const { closeIfNarrow } = sidebar;
  const navigate = useCallback(
    (href: string) => {
      closeIfNarrow();
      onNavigate(href);
    },
    [closeIfNarrow, onNavigate],
  );
  const failure = session.error ?? (flags.data ? null : flags.error);
  const signedOut = failure?.status === 401;

  useEffect(() => {
    if (signedOut) onSignedOut();
  }, [signedOut, onSignedOut]);

  if (failure && !signedOut) return <ErrorMessage>{failure.message}</ErrorMessage>;
  if (!session.data || !flags.data) return <InfoMessage>{t('loading')}</InfoMessage>;

  const logout = () => signOut(undefined, { onSettled: onSignedOut });
  return (
    <ShellContext.Provider
      value={{
        t,
        pathname,
        onNavigate: navigate,
        logout,
        user: session.data,
        flags: flags.data,
        sidebarOpen: sidebar.open,
        toggleSidebar: sidebar.toggle,
      }}
    >
      {children}
    </ShellContext.Provider>
  );
};

const Root = ({ children }: { children: ReactNode }) => {
  const { sidebarOpen } = useShell();
  return <div className={sidebarOpen ? 'shell' : 'shell shell-wide'}>{children}</div>;
};

const Sidebar = ({ children }: { children: ReactNode }) => {
  const { t, sidebarOpen, toggleSidebar } = useShell();
  if (!sidebarOpen) return null;
  return (
    <aside className="sidebar">
      <StringLights />
      <div className="sidebar-top">
        <strong className="brand">{t('brand')}</strong>
        <MenuButton label={t('hideMenu')} expanded onClick={toggleSidebar} />
      </div>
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
  const { t, user, flags, pathname, sidebarOpen, toggleSidebar } = useShell();
  const access = routeAccess(pathname, user.role, flags);
  return (
    <main className="content">
      {!sidebarOpen && <MenuButton label={t('showMenu')} expanded={false} onClick={toggleSidebar} />}
      {access === 'allowed' ? children : <InfoMessage>{t(access)}</InfoMessage>}
    </main>
  );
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
