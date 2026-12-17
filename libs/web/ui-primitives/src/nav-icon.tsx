const PATHS: Record<string, string> = {
  '/sales': 'M3 4h2l2.4 11h10.2L20 7H6M9 20h.01M17 20h.01',
  '/inventory': 'M3 8l9-5 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8',
  '/catalog': 'M10 2h4v5c0 1.5 2 2.5 2 5v9H8v-9c0-2.5 2-3.500 2-5V2zM8 14h8',
  '/purchases': 'M2 6h12v10H2zM14 9h4l4 4v3h-8M6 19h.01M18 19h.01',
  '/reports': 'M4 20V11M10 20V4M16 20v-7M21 20H3',
  '/audit': 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6l8-3zM9 12l2 2 4-4',
};

export const NavIcon = ({ href }: { href: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="nav-icon">
    <path d={PATHS[href] ?? ''} />
  </svg>
);
