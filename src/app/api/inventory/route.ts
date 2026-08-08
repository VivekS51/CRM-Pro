import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getInventoryOverview } from '@/modules/inventory/service';
import { paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, paginatedResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'inventory:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getInventoryOverview({
    ...params,
    stockStatus: searchParams.get('stockStatus') as 'ok' | 'low' | 'out' | undefined,
  });

  return paginatedResponse(result.products, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});
