import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';

interface Labelled {
  label: string;
}

export const TextField = ({ label, ...input }: Labelled & InputHTMLAttributes<HTMLInputElement>) => {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input {...input} id={id} />
    </div>
  );
};

/** Children are <option> elements. */
export const SelectField = ({
  label,
  children,
  ...select
}: Labelled & { children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) => {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select {...select} id={id}>
        {children}
      </select>
    </div>
  );
};

export const CheckboxField = ({ label, ...input }: Labelled & InputHTMLAttributes<HTMLInputElement>) => (
  <label className="checkbox">
    <input {...input} type="checkbox" />
    {label}
  </label>
);
