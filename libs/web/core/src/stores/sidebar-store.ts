import { create } from 'zustand';

const STORAGE_KEY = 'licoreria.sidebar';
const NARROW_PX = 800;

export const isNarrowScreen = (): boolean => typeof window !== 'undefined' && window.innerWidth <= NARROW_PX;

/** Closed by default on narrow screens, where it covers the content. */
const initiallyOpen = (): boolean => {
  if (typeof window === 'undefined') return true;
  return !isNarrowScreen() && window.localStorage.getItem(STORAGE_KEY) !== 'closed';
};

interface SidebarState {
  open: boolean;
  toggle: () => void;
  closeIfNarrow: () => void;
}

export const useSidebarStore = create<SidebarState>()((set, get) => ({
  open: initiallyOpen(),
  toggle: () => {
    const open = !get().open;
    if (!isNarrowScreen()) window.localStorage.setItem(STORAGE_KEY, open ? 'open' : 'closed');
    set({ open });
  },
  closeIfNarrow: () => {
    if (isNarrowScreen()) set({ open: false });
  },
}));
