import type { ReactNode } from 'react';

const Root = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul className="product-grid" aria-label={label}>
    {children}
  </ul>
);

interface TileProps {
  image: ReactNode;
  name: string;
  detail: string;
  price: string;
  actionLabel: string;
  onSelect: () => void;
}

/** The whole tile is the button, so every product has the same large target. */
const Tile = ({ image, name, detail, price, actionLabel, onSelect }: TileProps) => (
  <li>
    <button type="button" className="product-tile" aria-label={`${actionLabel} ${name}`} onClick={onSelect}>
      <span className="product-picture">{image}</span>
      <span className="product-name">{name}</span>
      <span className="product-detail">{detail}</span>
      <span className="product-price">{price}</span>
      <span className="product-add" aria-hidden="true">
        +
      </span>
    </button>
  </li>
);

export const ProductGrid = { Root, Tile };
