import { prisma } from '@/lib/db/prisma';
import { Prisma } from '@prisma/client';

export async function createAuditLog(data: {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
}) {
  await prisma.auditLog.create({
    data: {
      ...data,
      metadata: data.metadata ? (data.metadata as Prisma.InputJsonValue) : undefined,
    },
  });
}

export async function getAuditLogs(params: {
  page: number;
  pageSize: number;
  action?: string;
  entityType?: string;
  userId?: string;
  search?: string;
}) {
  const where: Prisma.AuditLogWhereInput = {};

  if (params.action) where.action = params.action;
  if (params.entityType) where.entityType = params.entityType;
  if (params.userId) where.userId = params.userId;

  if (params.search) {
    where.OR = [
      { action: { contains: params.search, mode: 'insensitive' } },
      { entityType: { contains: params.search, mode: 'insensitive' } },
      { user: { name: { contains: params.search, mode: 'insensitive' } } },
    ];
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { logs, total };
}
