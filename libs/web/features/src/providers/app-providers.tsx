'use client';

import type { ReactNode } from 'react';
import { QueryProvider } from '@licoreria/hooks/query/query-provider';

export const AppProviders = ({ children }: { children: ReactNode }) => <QueryProvider>{children}</QueryProvider>;
