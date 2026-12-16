import { cookies } from 'next/headers';
import type { AuthTokens } from '@licoreria/contracts/auth';

const ACCESS = 'access_token';
const REFRESH = 'refresh_token';
const REFRESH_MAX_AGE = Number(process.env.REFRESH_TOKEN_TTL_SECONDS ?? 604_800);

// COOKIE_SECURE=true belongs to any deployment behind HTTPS; local HTTP would drop the cookie.
const options = {
  httpOnly: true,
  sameSite: 'strict',
  path: '/',
  secure: process.env.COOKIE_SECURE === 'true',
  maxAge: REFRESH_MAX_AGE,
} as const;

export const readSession = async (): Promise<{ accessToken?: string; refreshToken?: string }> => {
  const jar = await cookies();
  return { accessToken: jar.get(ACCESS)?.value, refreshToken: jar.get(REFRESH)?.value };
};

export const writeSession = async ({ accessToken, refreshToken }: AuthTokens): Promise<void> => {
  const jar = await cookies();
  jar.set(ACCESS, accessToken, options);
  jar.set(REFRESH, refreshToken, options);
};

export const clearSession = async (): Promise<void> => {
  const jar = await cookies();
  jar.delete(ACCESS);
  jar.delete(REFRESH);
};
