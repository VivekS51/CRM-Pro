import { getSession } from '@/lib/auth/guard';
import { apiHandler, successResponse, errorResponse } from '@/lib/errors/handler';
import { AppError } from '@/lib/errors/app-error';
import { prisma } from '@/lib/db/prisma';

export const GET = apiHandler(async () => {
  const session = await getSession();

  if (!session.isLoggedIn) {
    throw new AppError('UNAUTHORIZED', 'Not authenticated', 401);
  }

  // Get fresh user data
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw new AppError('UNAUTHORIZED', 'Account not found or deactivated', 401);
  }

  return successResponse({ user });
});
