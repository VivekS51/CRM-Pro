import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { confirmChallan } from '@/modules/challans/service';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const POST = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'challans:confirm');

  const { id } = await context!.params;
  const challan = await confirmChallan(id, session.userId);

  return successResponse(challan);
});
