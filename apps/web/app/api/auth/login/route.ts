import { NextResponse, type NextRequest } from 'next/server';
import type { AuthTokens } from '@licoreria/contracts/auth';
import { createBackendClient } from '@licoreria/core/http/backend-client';
import { writeSession } from '../../../../server/session-cookies';

export const POST = async (request: NextRequest) => {
  try {
    const response = await createBackendClient().post<AuthTokens>('/auth/login', await request.json());
    if (response.status !== 200) return NextResponse.json(response.data, { status: response.status });
    await writeSession(response.data);
    return NextResponse.json(response.data.user);
  } catch {
    return NextResponse.json({ statusCode: 502, message: 'API unavailable' }, { status: 502 });
  }
};
