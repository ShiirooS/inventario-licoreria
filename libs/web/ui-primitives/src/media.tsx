import type { ReactNode } from 'react';
import { Icon } from './icon';

interface MediaProps {
  children: ReactNode;
}

export const ProductLabel = ({ children }: MediaProps) => (
  <span className="media">
    <span className="media-mark">
      <Icon name="bottle" />
    </span>
    <span>{children}</span>
  </span>
);

export const PictureLabel = ({ picture, children }: MediaProps & { picture: ReactNode }) => (
  <span className="media">
    <span className="media-picture">{picture}</span>
    <span>{children}</span>
  </span>
);

export const UserLabel = ({ name }: { name: string }) => (
  <span className="media">
    <span className="media-mark media-round" aria-hidden="true" data-initial={name.charAt(0).toUpperCase()} />
    <span>{name}</span>
  </span>
);
