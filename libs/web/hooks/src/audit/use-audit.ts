import { useQuery } from '@tanstack/react-query';
import type { AuditEntry } from '@licoreria/contracts/audit';
import { browserClient } from '@licoreria/core/http/browser-client';

export const useAuditEntries = () =>
  useQuery({
    queryKey: ['audit'],
    queryFn: async () => (await browserClient.get<AuditEntry[]>('/audit')).data,
  });
