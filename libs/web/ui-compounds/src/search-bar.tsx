import type { FormEvent } from 'react';
import { SecondaryButton } from '@licoreria/ui-primitives/buttons';
import { TextField } from '@licoreria/ui-primitives/fields';

interface SearchBarProps {
  label: string;
  submitLabel: string;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

/** One line: field and button. Searches on submit, so a barcode reader works as a keyboard. */
export const SearchBar = ({ label, submitLabel, value, onChange, onSubmit }: SearchBarProps) => {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form role="search" className="search-bar" onSubmit={submit}>
      <TextField
        label={label}
        placeholder={label}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <SecondaryButton type="submit">{submitLabel}</SecondaryButton>
    </form>
  );
};
