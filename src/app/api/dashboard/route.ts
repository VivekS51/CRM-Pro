import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getDashboardData } from '@/modules/dashboard/service';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async () => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'dashboard:read');

  const data = await getDashboardData();

  return successResponse(data);
});
