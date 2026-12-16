import type { ReactNode } from 'react';

interface MessageProps {
  children: ReactNode;
}

export const ErrorMessage = ({ children }: MessageProps) => (
  <p role="alert" className="message message-error">
    {children}
  </p>
);
export const SuccessMessage = ({ children }: MessageProps) => (
  <p role="status" className="message message-success">
    {children}
  </p>
);
/** Loading and empty states. */
export const InfoMessage = ({ children }: MessageProps) => (
  <p role="status" className="message">
    {children}
  </p>
);
