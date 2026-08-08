import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { cancelChallan } from '@/modules/challans/service';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const POST = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'challans:cancel');

  const { id } = await context!.params;
  const challan = await cancelChallan(id, session.userId);

  return successResponse(challan);
});
