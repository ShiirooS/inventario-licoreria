import type { Role } from '@licoreria/contracts/auth';
import type { FlagMap, ModuleFlag } from '@licoreria/contracts/flags';

export interface NavigationItem {
  href: string;
  labelKey: string;
  flag: ModuleFlag;
  roles: readonly Role[];
}

export const NAVIGATION: readonly NavigationItem[] = [
  { href: '/sales', labelKey: 'nav.sales', flag: 'module.sales', roles: ['ADMIN', 'CASHIER'] },
  { href: '/inventory', labelKey: 'nav.inventory', flag: 'module.inventory', roles: ['ADMIN', 'CASHIER', 'WAREHOUSE'] },
  { href: '/catalog', labelKey: 'nav.catalog', flag: 'module.catalog', roles: ['ADMIN', 'CASHIER', 'WAREHOUSE'] },
  { href: '/purchases', labelKey: 'nav.purchases', flag: 'module.purchases', roles: ['ADMIN', 'WAREHOUSE'] },
  { href: '/reports', labelKey: 'nav.reports', flag: 'module.reports', roles: ['ADMIN'] },
  { href: '/audit', labelKey: 'nav.audit', flag: 'module.audit', roles: ['ADMIN'] },
];

export const visibleNavigation = (role: Role, flags: FlagMap): NavigationItem[] =>
  NAVIGATION.filter((item) => flags[item.flag] && item.roles.includes(role));

export type RouteAccess = 'allowed' | 'forbidden' | 'moduleOff';

export const routeAccess = (pathname: string, role: Role, flags: FlagMap): RouteAccess => {
  const item = NAVIGATION.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  if (!item) return 'allowed';
  if (!item.roles.includes(role)) return 'forbidden';
  return flags[item.flag] ? 'allowed' : 'moduleOff';
};
