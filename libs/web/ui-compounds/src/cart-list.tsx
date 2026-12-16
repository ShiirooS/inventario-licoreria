import type { ReactNode } from 'react';

const Root = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul className="cart-list" aria-label={label}>
    {children}
  </ul>
);

interface LineProps {
  name: string;
  amount: string;
  /** Quantity field and remove button. */
  children: ReactNode;
}

const Line = ({ name, amount, children }: LineProps) => (
  <li>
    <span className="cart-name">{name}</span>
    <strong className="cart-amount">{amount}</strong>
    <div className="cart-controls">{children}</div>
  </li>
);

export const CartList = { Root, Line };
