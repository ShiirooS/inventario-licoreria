import { useSidebarStore } from '@licoreria/core/stores/sidebar-store';

/** The only door from the UI to the sidebar store. */
export const useSidebar = () => {
  const open = useSidebarStore((state) => state.open);
  const toggle = useSidebarStore((state) => state.toggle);
  const closeIfNarrow = useSidebarStore((state) => state.closeIfNarrow);
  return { open, toggle, closeIfNarrow };
};
