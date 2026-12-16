import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AppProviders } from '@licoreria/features/providers/app-providers';
import './globals.css';

export const metadata: Metadata = { title: "Dike Rosemary's Wine Store" };

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html lang="es">
    <body>
      <AppProviders>{children}</AppProviders>
    </body>
  </html>
);

export default RootLayout;
