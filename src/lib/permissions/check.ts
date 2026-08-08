import { SessionData } from '@/lib/auth/session';
import { Permission, hasPermission } from './roles';
import { AppError } from '@/lib/errors/app-error';

/**
 * Check if the current session user has the required permission.
 * Throws ForbiddenError if not authorized.
 */
export function requirePermission(
  session: SessionData,
  permission: Permission
): void {
  if (!session.isLoggedIn) {
    throw new AppError('UNAUTHORIZED', 'Authentication required', 401);
  }

  if (!hasPermission(session.role, permission)) {
    throw new AppError(
      'FORBIDDEN',
      `You do not have permission to perform this action`,
      403
    );
  }
}

/**
 * Check if the current session user has any of the required permissions.
 */
export function requireAnyPermission(
  session: SessionData,
  permissions: Permission[]
): void {
  if (!session.isLoggedIn) {
    throw new AppError('UNAUTHORIZED', 'Authentication required', 401);
  }

  const hasAny = permissions.some((p) => hasPermission(session.role, p));
  if (!hasAny) {
    throw new AppError(
      'FORBIDDEN',
      `You do not have permission to perform this action`,
      403
    );
  }
}
