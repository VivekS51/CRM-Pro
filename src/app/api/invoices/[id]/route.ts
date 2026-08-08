import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getInvoiceById } from '@/modules/invoices/service';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async (_req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'invoices:read');

  const { id } = await context!.params;
  const invoice = await getInvoiceById(id);

  return successResponse(invoice);
});
