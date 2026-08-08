import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getCustomerSelect } from '@/modules/customers/service';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async () => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'customers:read');

  const customers = await getCustomerSelect();
  return successResponse(customers);
});
