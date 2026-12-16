import type { FormEvent, ReactNode } from 'react';

interface Slot {
  children: ReactNode;
}

const Root = ({ label, onSubmit, children }: Slot & { label: string; onSubmit: () => void }) => {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form aria-label={label} className="form" onSubmit={submit}>
      {children}
    </form>
  );
};
const Fields = ({ children }: Slot) => <div className="form-fields">{children}</div>;
const Actions = ({ children }: Slot) => <div className="form-actions">{children}</div>;

/** Submit with <PrimaryButton type="submit">. */
export const Form = { Root, Fields, Actions };
