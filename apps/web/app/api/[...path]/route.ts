import { NextResponse, type NextRequest } from 'next/server';
import { createBackendClient } from '@licoreria/core/http/backend-client';
import { refreshSession } from '../../../server/refresh-session';
import { clearSession, readSession, writeSession } from '../../../server/session-cookies';

interface Context {
  params: Promise<{ path: string[] }>;
}

const proxy = async (request: NextRequest, { params }: Context): Promise<Response> => {
  const { path } = await params;
  const url = `/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;
  const text = await request.text();
  const call = (token?: string) =>
    createBackendClient(token).request<unknown>({
      url,
      method: request.method,
      data: text || undefined,
      headers: text ? { 'Content-Type': 'application/json' } : undefined,
    });

  try {
    const { accessToken, refreshToken } = await readSession();
    let response = await call(accessToken);
    if (response.status === 401 && refreshToken) {
      const tokens = await refreshSession(refreshToken);
      if (tokens) {
        await writeSession(tokens);
        response = await call(tokens.accessToken);
      } else {
        await clearSession();
      }
    }
    if (response.status === 204) return new Response(null, { status: 204 });
    return NextResponse.json(response.data, { status: response.status });
  } catch {
    return NextResponse.json({ statusCode: 502, message: 'API unavailable' }, { status: 502 });
  }
};

export { proxy as DELETE, proxy as GET, proxy as PATCH, proxy as POST };
