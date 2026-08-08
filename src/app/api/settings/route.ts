import { getSessionOrThrow } from '@/lib/auth/guard';
import { requirePermission } from '@/lib/permissions/check';
import { prisma } from '@/lib/db/prisma';
import { companySettingsSchema } from '@/lib/validation/schemas';
import { apiHandler, successResponse } from '@/lib/errors/handler';

export const GET = apiHandler(async () => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'settings:read');

  let settings = await prisma.companySettings.findFirst();
  if (!settings) {
    settings = await prisma.companySettings.create({
      data: { companyName: 'My Company' },
    });
  }

  return successResponse(settings);
});

export const PATCH = apiHandler(async (req) => {
  const session = await getSessionOrThrow();
  requirePermission(session, 'settings:update');

  const body = await req.json();
  const data = companySettingsSchema.parse(body);

  let settings = await prisma.companySettings.findFirst();
  if (settings) {
    settings = await prisma.companySettings.update({
      where: { id: settings.id },
      data,
    });
  } else {
    settings = await prisma.companySettings.create({ data });
  }

  return successResponse(settings);
});
