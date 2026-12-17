import type { ReactNode } from 'react';

interface Slot {
  children: ReactNode;
}

const Root = ({ children }: Slot) => <section className="card">{children}</section>;
const Title = ({ children }: Slot) => <h2 className="card-title">{children}</h2>;
const Body = ({ children }: Slot) => <div className="card-body">{children}</div>;
const Footer = ({ children }: Slot) => <footer className="card-footer">{children}</footer>;

export const Card = { Root, Title, Body, Footer };
