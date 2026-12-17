import { useSidebarStore } from './sidebar-store';

const setWidth = (width: number) => Object.defineProperty(window, 'innerWidth', { value: width, configurable: true });

beforeEach(() => {
  window.localStorage.clear();
  setWidth(1280);
  useSidebarStore.setState({ open: true });
});

describe('sidebar store', () => {
  it('remembers that the user hid the sidebar', () => {
    useSidebarStore.getState().toggle();
    expect(useSidebarStore.getState().open).toBe(false);
    expect(window.localStorage.getItem('licoreria.sidebar')).toBe('closed');
  });

  it('stays open after navigating on a wide screen', () => {
    useSidebarStore.getState().closeIfNarrow();
    expect(useSidebarStore.getState().open).toBe(true);
  });

  it('closes after navigating on a narrow screen', () => {
    setWidth(390);
    useSidebarStore.getState().closeIfNarrow();
    expect(useSidebarStore.getState().open).toBe(false);
  });
});
