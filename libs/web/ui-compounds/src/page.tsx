import type { ReactNode } from 'react';

interface Slot {
  children: ReactNode;
}

const Root = ({ children }: Slot) => <div className="page">{children}</div>;
const Header = ({ children }: Slot) => <header className="page-header">{children}</header>;
const Title = ({ children }: Slot) => <h1>{children}</h1>;
const Actions = ({ children }: Slot) => <div className="page-actions">{children}</div>;
const Body = ({ children }: Slot) => <div className="page-body">{children}</div>;
/** Two columns on wide screens: main content and a side panel. */
const Columns = ({ children }: Slot) => <div className="page-columns">{children}</div>;
/** Side panel of Columns: stays in view while the main content scrolls. */
const Side = ({ children }: Slot) => <div className="page-side">{children}</div>;
const Halves = ({ children }: Slot) => <div className="page-halves">{children}</div>;

export const Page = { Root, Header, Title, Actions, Body, Columns, Side, Halves };
