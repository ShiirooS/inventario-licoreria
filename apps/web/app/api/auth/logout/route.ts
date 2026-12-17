import { createBackendClient } from '@licoreria/core/http/backend-client';
import { clearSession, readSession } from '../../../../server/session-cookies';

export const POST = async () => {
  const { refreshToken } = await readSession();
  if (refreshToken) {
    // The browser session ends even if the API is down; the token then expires by TTL.
    await createBackendClient().post('/auth/logout', { refreshToken }).catch(() => undefined);
  }
  await clearSession();
  return new Response(null, { status: 204 });
};
