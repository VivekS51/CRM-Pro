import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getCustomerById, updateCustomer } from '@/modules/customers/service';
import { updateCustomerSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'customers:read');

  const { id } = await context!.params;
  const customer = await getCustomerById(id);

  return successResponse(customer);
});

export const PATCH = apiHandler(async (req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'customers:update');

  const { id } = await context!.params;
  const body = await req.json();
  const data = updateCustomerSchema.parse(body);

  const customer = await updateCustomer(id, data, session.userId);

  return successResponse(customer);
});

export const DELETE = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'customers:delete');

  const { id } = await context!.params;
  const customer = await updateCustomer(id, { status: 'INACTIVE' }, session.userId);

  return successResponse(customer);
});
