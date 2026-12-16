import type { ReactNode } from 'react';

interface Slot {
  children?: ReactNode;
}

const Root = ({ label, children }: Slot & { label: string }) => (
  <div className="table-scroll">
    <table aria-label={label}>{children}</table>
  </div>
);
const Head = ({ children }: Slot) => (
  <thead>
    <tr>{children}</tr>
  </thead>
);
const HeadCell = ({ children }: Slot) => <th scope="col">{children}</th>;
const NumberHeadCell = ({ children }: Slot) => (
  <th scope="col" className="numeric">
    {children}
  </th>
);
const Body = ({ children }: Slot) => <tbody>{children}</tbody>;
const Row = ({ children }: Slot) => <tr>{children}</tr>;
const Cell = ({ children }: Slot) => <td>{children}</td>;
const NumberCell = ({ children }: Slot) => <td className="numeric">{children}</td>;

export const DataTable = { Root, Head, HeadCell, NumberHeadCell, Body, Row, Cell, NumberCell };
