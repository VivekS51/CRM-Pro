import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { updateFollowUp } from '@/modules/followups/service';
import { updateFollowUpSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const PATCH = apiHandler(async (req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'followups:update');

  const { id } = await context!.params;
  const body = await req.json();
  const data = updateFollowUpSchema.parse(body);

  const followUp = await updateFollowUp(id, data);

  return successResponse(followUp);
});
