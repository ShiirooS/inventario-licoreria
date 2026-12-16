import type { ReactNode } from 'react';

const Root = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul className="cart-list" aria-label={label}>
    {children}
  </ul>
);

interface LineProps {
  image: ReactNode;
  name: string;
  amount: string;
  /** Quantity field and remove button. */
  children: ReactNode;
}

const Line = ({ image, name, amount, children }: LineProps) => (
  <li>
    <span className="cart-picture">{image}</span>
    <span className="cart-name">{name}</span>
    <strong className="cart-amount">{amount}</strong>
    <div className="cart-controls">{children}</div>
  </li>
);

export const CartList = { Root, Line };
