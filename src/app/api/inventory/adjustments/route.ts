import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { adjustStock } from '@/modules/inventory/service';
import { stockAdjustmentSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const POST = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'inventory:adjust');

  const body = await req.json();
  const data = stockAdjustmentSchema.parse(body);

  const movement = await adjustStock(data, session.userId);

  return successResponse(movement, 201);
});
