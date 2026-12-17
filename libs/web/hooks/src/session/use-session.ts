import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LoginRequest, SessionUser } from '@licoreria/contracts/auth';
import type { FlagMap } from '@licoreria/contracts/flags';
import { browserClient } from '@licoreria/core/http/browser-client';

const get = async <T>(url: string): Promise<T> => (await browserClient.get<T>(url)).data;

export const useSession = () => useQuery({ queryKey: ['session'], queryFn: () => get<SessionUser>('/auth/me') });

/** Polled so a module switched off in GrowthBook disappears from the menu without a reload. */
export const useFlags = () =>
  useQuery({ queryKey: ['flags'], queryFn: () => get<FlagMap>('/flags'), refetchInterval: 10_000 });

export const useLogin = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (body: LoginRequest) => (await browserClient.post<SessionUser>('/auth/login', body)).data,
    onSuccess: (user) => {
      client.clear();
      client.setQueryData(['session'], user);
    },
  });
};

export const useLogout = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await browserClient.post('/auth/logout');
    },
    onSuccess: () => client.clear(),
  });
};
