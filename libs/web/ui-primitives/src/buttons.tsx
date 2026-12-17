import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export const PrimaryButton = (props: ButtonProps) => <button type="button" {...props} className="btn btn-primary" />;
export const SecondaryButton = (props: ButtonProps) => <button type="button" {...props} className="btn btn-secondary" />;
export const DangerButton = (props: ButtonProps) => <button type="button" {...props} className="btn btn-danger" />;

export const FilterChip = ({ pressed, ...props }: ButtonProps & { pressed: boolean }) => (
  <button type="button" {...props} aria-pressed={pressed} className="chip" />
);

/** Quiet actions inside a table row: they must not compete with the main button of the screen. */
export const RowButton = (props: ButtonProps) => <button type="button" {...props} className="row-btn" />;
export const RowDangerButton = (props: ButtonProps) => <button type="button" {...props} className="row-btn row-btn-danger" />;
