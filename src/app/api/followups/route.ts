import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getFollowUps, createFollowUp } from '@/modules/followups/service';
import { createFollowUpSchema, paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse, paginatedResponse } from '@/lib/errors/handler';
import { FollowUpStatus, FollowUpPriority } from '@prisma/client';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'followups:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getFollowUps({
    ...params,
    status: searchParams.get('status') as FollowUpStatus | undefined,
    priority: searchParams.get('priority') as FollowUpPriority | undefined,
    customerId: searchParams.get('customerId') || undefined,
    filter: searchParams.get('filter') as 'upcoming' | 'overdue' | 'today' | undefined,
  });

  return paginatedResponse(result.followUps, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});

export const POST = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'followups:create');

  const body = await req.json();
  const data = createFollowUpSchema.parse(body);

  const followUp = await createFollowUp(data, session.userId);

  return successResponse(followUp, 201);
});
