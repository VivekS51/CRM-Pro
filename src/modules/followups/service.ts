import { prisma } from '@/lib/db/prisma';
import { AppError } from '@/lib/errors/app-error';
import { Prisma, FollowUpStatus, FollowUpPriority } from '@prisma/client';

export async function createFollowUp(
  data: {
    customerId: string;
    title: string;
    description?: string;
    followUpDate: string;
    priority?: FollowUpPriority;
  },
  userId: string
) {
  // Verify customer exists
  const customer = await prisma.customer.findUnique({
    where: { id: data.customerId },
    select: { id: true, status: true },
  });

  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer not found', 404);
  }

  const followUp = await prisma.followUp.create({
    data: {
      customerId: data.customerId,
      assignedToId: userId,
      title: data.title,
      description: data.description,
      followUpDate: new Date(data.followUpDate),
      priority: data.priority || 'MEDIUM',
    },
    include: {
      customer: { select: { id: true, name: true, customerCode: true } },
      assignedTo: { select: { id: true, name: true } },
    },
  });

  return followUp;
}

export async function getFollowUps(params: {
  page: number;
  pageSize: number;
  search?: string;
  status?: FollowUpStatus;
  priority?: FollowUpPriority;
  customerId?: string;
  filter?: 'upcoming' | 'overdue' | 'today';
}) {
  const where: Prisma.FollowUpWhereInput = {};

  if (params.search) {
    where.OR = [
      { title: { contains: params.search, mode: 'insensitive' } },
      { customer: { name: { contains: params.search, mode: 'insensitive' } } },
    ];
  }

  if (params.status) {
    where.status = params.status;
  }

  if (params.priority) {
    where.priority = params.priority;
  }

  if (params.customerId) {
    where.customerId = params.customerId;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  if (params.filter === 'overdue') {
    where.followUpDate = { lt: today };
    where.status = 'PENDING';
  } else if (params.filter === 'today') {
    where.followUpDate = { gte: today, lt: tomorrow };
    where.status = 'PENDING';
  } else if (params.filter === 'upcoming') {
    where.followUpDate = { gte: today, lte: nextWeek };
    where.status = 'PENDING';
  }

  const [followUps, total] = await Promise.all([
    prisma.followUp.findMany({
      where,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy: { followUpDate: 'asc' },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        assignedTo: { select: { id: true, name: true } },
      },
    }),
    prisma.followUp.count({ where }),
  ]);

  return { followUps, total };
}

export async function updateFollowUp(
  id: string,
  data: {
    title?: string;
    description?: string;
    followUpDate?: string;
    priority?: FollowUpPriority;
    status?: FollowUpStatus;
  }
) {
  const followUp = await prisma.followUp.findUnique({ where: { id } });
  if (!followUp) {
    throw new AppError('NOT_FOUND', 'Follow-up not found', 404);
  }

  // Validate status transition
  if (data.status) {
    const validTransitions: Record<string, string[]> = {
      PENDING: ['COMPLETED', 'CANCELLED'],
      COMPLETED: [],
      CANCELLED: [],
    };

    if (!validTransitions[followUp.status]?.includes(data.status)) {
      throw new AppError(
        'INVALID_STATUS_TRANSITION',
        `Cannot change follow-up status from ${followUp.status} to ${data.status}`,
        422
      );
    }
  }

  return prisma.followUp.update({
    where: { id },
    data: {
      ...data,
      followUpDate: data.followUpDate ? new Date(data.followUpDate) : undefined,
    },
    include: {
      customer: { select: { id: true, name: true, customerCode: true } },
      assignedTo: { select: { id: true, name: true } },
    },
  });
}

export async function getFollowUpStats() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);

  const [overdue, upcoming, todayCount] = await Promise.all([
    prisma.followUp.count({
      where: { followUpDate: { lt: today }, status: 'PENDING' },
    }),
    prisma.followUp.count({
      where: { followUpDate: { gte: today, lte: nextWeek }, status: 'PENDING' },
    }),
    prisma.followUp.count({
      where: {
        followUpDate: { gte: today, lt: new Date(today.getTime() + 86400000) },
        status: 'PENDING',
      },
    }),
  ]);

  return { overdue, upcoming, today: todayCount };
}
