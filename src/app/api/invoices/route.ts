import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { getInvoices } from '@/modules/invoices/service';
import { paginationSchema } from '@/lib/validation/schemas';
import { apiHandler, paginatedResponse } from '@/lib/errors/handler';
import { InvoiceStatus } from '@prisma/client';

export const GET = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'invoices:read');

  const { searchParams } = new URL(req.url);
  const params = paginationSchema.parse(Object.fromEntries(searchParams));

  const result = await getInvoices({
    ...params,
    status: searchParams.get('status') as InvoiceStatus | undefined,
    customerId: searchParams.get('customerId') || undefined,
  });

  return paginatedResponse(result.invoices, {
    page: params.page,
    pageSize: params.pageSize,
    total: result.total,
  });
});
