import type { ReactNode } from 'react';

interface ProductPreviewProps {
  image: ReactNode;
  name: string;
  category: string;
  detail: string;
  price: string;
}

/** Live picture of the product being written. Decorative: the form already says the same. */
export const ProductPreview = ({ image, name, category, detail, price }: ProductPreviewProps) => (
  <div className="product-preview" aria-hidden="true">
    <span className="preview-mark">{image}</span>
    <span className="preview-category">{category}</span>
    <strong className="preview-name">{name}</strong>
    <span className="preview-detail">{detail}</span>
    <span className="preview-price">{price}</span>
  </div>
);
