const PATHS = {
  money: 'M3 6h18v12H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M6 9v.01M18 15v.01',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  box: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.01',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
  users: 'M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 20c0-4 3-6 6-6s6 2 6 6M16 5.500a3 3 0 0 1 0 5M18 14.500c2 .8 3 2.800 3 5.500',
  in: 'M12 3v12M7 10l5 5 5-5M4 20h16',
  out: 'M12 15V3M7 8l5-5 5 5M4 20h16',
  truck: 'M2 6h12v10H2zM14 9h4l4 4v3h-8M6 19h.01M18 19h.01',
  layers: 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5',
  bottle: 'M10 2h4v5c0 1.500 2 2.500 2 5v9H8v-9c0-2.500 2-3.500 2-5zM8 14h8',
  close: 'M6 6l12 12M18 6L6 18',
} as const;

export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="nav-icon">
    <path d={PATHS[name]} />
  </svg>
);
