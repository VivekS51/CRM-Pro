import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getCustomers, createCustomer } from '@/modules/customers/service';
import { createCustomerSchema, paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse, paginatedResponse } from '@/lib/errors/handler';
import { CustomerStatus } from '@prisma/client';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'customers:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));
  const status = searchParams.get('status') as CustomerStatus | null;

  const result = await getCustomers({
    ...params,
    status: status || undefined,
  });

  return paginatedResponse(result.customers, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});

export const POST = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'customers:create');

  const body = await req.json();
  const data = createCustomerSchema.parse(body);

  const customer = await createCustomer(data, session.userId);

  return successResponse(customer, 201);
});
