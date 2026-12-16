import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export const PrimaryButton = (props: ButtonProps) => <button type="button" {...props} className="btn btn-primary" />;
export const SecondaryButton = (props: ButtonProps) => <button type="button" {...props} className="btn btn-secondary" />;
export const DangerButton = (props: ButtonProps) => <button type="button" {...props} className="btn btn-danger" />;
