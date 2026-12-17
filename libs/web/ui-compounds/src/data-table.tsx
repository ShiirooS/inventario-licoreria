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
interface CellSlot extends Slot {
  /** Column name, shown beside the value when the table stacks on narrow screens. */
  label?: string;
}

const Cell = ({ label, children }: CellSlot) => <td data-label={label}>{children}</td>;
/** For dates and codes: they stay on one line. */
const CodeCell = ({ label, children }: CellSlot) => (
  <td className="code" data-label={label}>
    {children}
  </td>
);
const NumberCell = ({ label, children }: CellSlot) => (
  <td className="numeric" data-label={label}>
    {children}
  </td>
);

export const DataTable = { Root, Head, HeadCell, NumberHeadCell, Body, Row, Cell, CodeCell, NumberCell };
