import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getProducts, createProduct } from '@/modules/products/service';
import { createProductSchema, paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse, paginatedResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'products:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getProducts({
    ...params,
    category: searchParams.get('category') || undefined,
    isActive: searchParams.get('isActive') === 'false' ? false : undefined,
    lowStock: searchParams.get('lowStock') === 'true',
  });

  return paginatedResponse(result.products, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});

export const POST = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'products:create');

  const body = await req.json();
  const data = createProductSchema.parse(body);

  const product = await createProduct(data, session.userId);

  return successResponse(product, 201);
});
