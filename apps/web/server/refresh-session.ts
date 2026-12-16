import type { AuthTokens } from '@licoreria/contracts/auth';
import { createBackendClient } from '@licoreria/core/http/backend-client';

const REUSE_MS = 10_000;
const inFlight = new Map<string, Promise<AuthTokens | null>>();

const requestTokens = async (refreshToken: string): Promise<AuthTokens | null> => {
  const response = await createBackendClient().post<AuthTokens>('/auth/refresh', { refreshToken });
  return response.status === 200 ? response.data : null;
};

/**
 * A refresh token works once, but a page fires several requests together when the access token expires.
 * They share one refresh, and its result stays a few seconds for requests that still carry the old cookie.
 */
export const refreshSession = (refreshToken: string): Promise<AuthTokens | null> => {
  const pending = inFlight.get(refreshToken);
  if (pending) return pending;
  const request = requestTokens(refreshToken);
  inFlight.set(refreshToken, request);
  setTimeout(() => inFlight.delete(refreshToken), REUSE_MS).unref();
  return request;
};
