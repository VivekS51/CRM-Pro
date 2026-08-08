import { cookies } from 'next/headers';
import { getIronSession } from 'iron-session';
import { SessionData, sessionOptions, defaultSession } from './session';

export async function getSession(): Promise<SessionData> {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  if (!session.isLoggedIn) {
    return defaultSession;
  }

  return session;
}

export async function getSessionOrThrow(): Promise<SessionData> {
  const session = await getSession();
  if (!session.isLoggedIn) {
    throw new AppError('UNAUTHORIZED', 'Authentication required', 401);
  }
  return session;
}

import { AppError } from '@/lib/errors/app-error';
