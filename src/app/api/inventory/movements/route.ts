import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getStockMovements } from '@/modules/inventory/service';
import { paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, paginatedResponse } from '@/lib/errors/handler';
import { StockMovementType, StockReferenceType } from '@prisma/client';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'inventory:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getStockMovements({
    ...params,
    productId: searchParams.get('productId') || undefined,
    type: searchParams.get('type') as StockMovementType | undefined,
    referenceType: searchParams.get('referenceType') as StockReferenceType | undefined,
  });

  return paginatedResponse(result.movements, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});
