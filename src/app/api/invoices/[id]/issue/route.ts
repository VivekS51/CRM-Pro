import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { issueInvoice } from '@/modules/invoices/service';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const POST = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'invoices:create');

  const { id } = await context!.params;
  const invoice = await issueInvoice(id, session.userId);

  return successResponse(invoice);
});
