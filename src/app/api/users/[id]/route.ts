import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getUserById, updateUser } from '@/modules/auth/service';
import { updateUserSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'users:read');

  const { id } = await context!.params;
  const user = await getUserById(id);

  return successResponse(user);
});

export const PATCH = apiHandler(async (req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'users:update');

  const { id } = await context!.params;
  const body = await req.json();
  const data = updateUserSchema.parse(body);

  const user = await updateUser(id, data, session.userId);

  return successResponse(user);
});
