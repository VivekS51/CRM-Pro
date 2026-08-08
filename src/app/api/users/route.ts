import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getUsers } from '@/modules/auth/service';
import { paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, paginatedResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'users:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getUsers(params);

  return paginatedResponse(result.users, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});
