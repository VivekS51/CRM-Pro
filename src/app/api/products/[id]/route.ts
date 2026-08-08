import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getProductById, updateProduct } from '@/modules/products/service';
import { updateProductSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'products:read');

  const { id } = await context!.params;
  const product = await getProductById(id);

  return successResponse(product);
});

export const PATCH = apiHandler(async (req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'products:update');

  const { id } = await context!.params;
  const body = await req.json();
  const data = updateProductSchema.parse(body);

  const product = await updateProduct(id, data, session.userId);

  return successResponse(product);
});
