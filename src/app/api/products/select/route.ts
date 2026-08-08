import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getProductSelect, getCategories } from '@/modules/products/service';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async () => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'products:read');

  const [products, categories] = await Promise.all([
    getProductSelect(),
    getCategories(),
  ]);

  return successResponse({ products, categories });
});
