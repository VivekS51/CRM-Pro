import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getChallans, createChallan } from '@/modules/challans/service';
import { createChallanSchema, paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse, paginatedResponse } from '@/lib/errors/handler';
import { ChallanStatus } from '@prisma/client';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'challans:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getChallans({
    ...params,
    status: searchParams.get('status') as ChallanStatus | undefined,
    customerId: searchParams.get('customerId') || undefined,
  });

  return paginatedResponse(result.challans, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});

export const POST = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'challans:create');

  const body = await req.json();
  const data = createChallanSchema.parse(body);

  const challan = await createChallan(data, session.userId);

  return successResponse(challan, 201);
});
