import type { ReactNode } from 'react';
import { AppShellFeature } from '@licoreria/features/app-shell/app-shell-feature';

const AppLayout = ({ children }: { children: ReactNode }) => <AppShellFeature>{children}</AppShellFeature>;

export default AppLayout;
