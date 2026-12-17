import type { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
}

export const NeutralBadge = ({ children }: BadgeProps) => <span className="badge">{children}</span>;
export const SuccessBadge = ({ children }: BadgeProps) => <span className="badge badge-success">{children}</span>;
export const WarningBadge = ({ children }: BadgeProps) => <span className="badge badge-warning">{children}</span>;
