import { cookies } from 'next/headers';
import { getIronSession } from 'iron-session';
import { SessionData, sessionOptions } from '@/lib/auth/session';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const POST = apiHandler(async () => {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  session.destroy();

  return successResponse({ message: 'Logged out successfully' });
});
