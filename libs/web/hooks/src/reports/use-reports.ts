import { useQuery } from '@tanstack/react-query';
import type { ReportSummary } from '@licoreria/contracts/reports';
import { browserClient } from '@licoreria/core/http/browser-client';

export const useReportSummary = () =>
  useQuery({
    queryKey: ['reports', 'summary'],
    queryFn: async () => (await browserClient.get<ReportSummary>('/reports/summary')).data,
  });
