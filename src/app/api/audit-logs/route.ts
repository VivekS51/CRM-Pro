import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getAuditLogs } from '@/modules/audit/service';
import { paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, paginatedResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'audit:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getAuditLogs({
    ...params,
    action: searchParams.get('action') || undefined,
    entityType: searchParams.get('entityType') || undefined,
    userId: searchParams.get('userId') || undefined,
  });

  return paginatedResponse(result.logs, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});
