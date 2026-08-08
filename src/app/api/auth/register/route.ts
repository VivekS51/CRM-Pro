import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { createUser } from '@/modules/auth/service';
import { registerSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const POST = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'users:create');

  const body = await req.json();
  const data = registerSchema.parse(body);

  const user = await createUser(data, session.userId);

  return successResponse({ user }, 201);
});
