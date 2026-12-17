import { MODULE_FLAGS, type FlagMap } from '@licoreria/contracts/flags';
import { routeAccess, visibleNavigation } from './navigation';

const allOn = Object.fromEntries(MODULE_FLAGS.map((flag) => [flag, true])) as FlagMap;
const hrefs = (...args: Parameters<typeof visibleNavigation>) => visibleNavigation(...args).map(({ href }) => href);

describe('navigation', () => {
  it('shows each role only its modules', () => {
    expect(hrefs('CASHIER', allOn)).toEqual(['/sales', '/inventory', '/catalog']);
    expect(hrefs('ADMIN', allOn)).toHaveLength(6);
  });

  it('hides a module whose flag is off and keeps the rest', () => {
    expect(hrefs('CASHIER', { ...allOn, 'module.sales': false })).toEqual(['/inventory', '/catalog']);
  });

  it('explains why a typed URL is not available', () => {
    expect(routeAccess('/audit', 'CASHIER', allOn)).toBe('forbidden');
    expect(routeAccess('/sales/receipt', 'CASHIER', { ...allOn, 'module.sales': false })).toBe('moduleOff');
    expect(routeAccess('/sales', 'CASHIER', allOn)).toBe('allowed');
  });
});
