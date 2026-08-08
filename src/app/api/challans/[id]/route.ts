import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getChallanById, updateChallan } from '@/modules/challans/service';
import { updateChallanSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'challans:read');

  const { id } = await context!.params;
  const challan = await getChallanById(id);

  return successResponse(challan);
});

export const PATCH = apiHandler(async (req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'challans:update');

  const { id } = await context!.params;
  const body = await req.json();
  const data = updateChallanSchema.parse(body);

  const challan = await updateChallan(id, data, session.userId);

  return successResponse(challan);
});
