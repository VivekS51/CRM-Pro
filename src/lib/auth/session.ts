import { SessionOptions } from 'iron-session';
import { Role } from '@prisma/client';

export interface SessionData {
  userId: string;
  email: string;
  name: string;
  role: Role;
  isLoggedIn: boolean;
}

export const defaultSession: SessionData = {
  userId: '',
  email: '',
  name: '',
  role: 'VIEWER' as Role,
  isLoggedIn: false,
};

export const sessionOptions: SessionOptions = {
  password: process.env.AUTH_SECRET || 'complex_password_at_least_32_characters_long_for_dev',
  cookieName: 'crm-session',
  cookieOptions: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24, // 24 hours
    path: '/',
  },
};
