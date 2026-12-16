import type { ReactNode } from 'react';

interface Slot {
  children: ReactNode;
}

const Group = ({ children }: Slot) => <div className="stats">{children}</div>;
const Root = ({ children }: Slot) => <div className="stat">{children}</div>;
const Label = ({ children }: Slot) => <span className="stat-label">{children}</span>;
const Value = ({ children }: Slot) => <strong className="stat-value">{children}</strong>;

export const Stat = { Group, Root, Label, Value };
