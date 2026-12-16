import type { ReactNode } from 'react';
import { Icon, type IconName } from '@licoreria/ui-primitives/icon';

interface Slot {
  children: ReactNode;
}

const Group = ({ children }: Slot) => <div className="stats">{children}</div>;
const Root = ({ children }: Slot) => <div className="stat">{children}</div>;
const Label = ({ children }: Slot) => <span className="stat-label">{children}</span>;
const Value = ({ children }: Slot) => <strong className="stat-value">{children}</strong>;
const Mark = ({ name }: { name: IconName }) => (
  <span className="stat-mark">
    <Icon name={name} />
  </span>
);

export const Stat = { Group, Root, Mark, Label, Value };
