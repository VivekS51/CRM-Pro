import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { createInvoiceFromChallan } from '@/modules/invoices/service';
import { createInvoiceFromChallanSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const POST = apiHandler(async (req, context) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'invoices:create');

  const { challanId } = await context!.params;
  const body = await req.json();
  const data = createInvoiceFromChallanSchema.parse(body);

  const invoice = await createInvoiceFromChallan(challanId, data, session.userId);

  return successResponse(invoice, 201);
});
