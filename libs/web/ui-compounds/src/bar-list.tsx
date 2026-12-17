import type { ReactNode } from 'react';

const Root = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul className="bar-list" aria-label={label}>
    {children}
  </ul>
);

interface ItemProps {
  name: string;
  value: number;
  max: number;
  display: string;
}

const Item = ({ name, value, max, display }: ItemProps) => (
  <li title={`${name}: ${display}`}>
    <span className="bar-name">{name}</span>
    <span className="bar-value">{display}</span>
    <span className="bar-track">
      <i style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%` }} />
    </span>
  </li>
);

/** Horizontal bars for comparing one measure. Every bar starts at zero. */
export const BarList = { Root, Item };
