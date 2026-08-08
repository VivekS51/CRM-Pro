import { prisma } from '@/lib/db/prisma';
import { AppError } from '@/lib/errors/app-error';
import { Prisma, CustomerStatus } from '@prisma/client';

export async function createCustomer(
  data: {
    name: string;
    email?: string;
    phone?: string;
    companyName?: string;
    billingAddress?: string;
    shippingAddress?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string;
    gstNumber?: string;
    notes?: string;
  },
  userId: string
) {
  // Generate customer code
  const lastCustomer = await prisma.customer.findFirst({
    orderBy: { customerCode: 'desc' },
    select: { customerCode: true },
  });

  let nextSeq = 1;
  if (lastCustomer) {
    const match = lastCustomer.customerCode.match(/CUST-(\d+)/);
    if (match) {
      nextSeq = parseInt(match[1], 10) + 1;
    }
  }

  const customerCode = `CUST-${String(nextSeq).padStart(4, '0')}`;

  const customer = await prisma.customer.create({
    data: {
      customerCode,
      ...data,
    },
  });

  // Audit log
  await prisma.auditLog.create({
    data: {
      userId,
      action: 'CREATE_CUSTOMER',
      entityType: 'Customer',
      entityId: customer.id,
      metadata: { customerCode, name: data.name },
    },
  });

  return customer;
}

export async function getCustomers(params: {
  page: number;
  pageSize: number;
  search?: string;
  status?: CustomerStatus;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) {
  const where: Prisma.CustomerWhereInput = {};

  if (params.search) {
    where.OR = [
      { name: { contains: params.search, mode: 'insensitive' } },
      { email: { contains: params.search, mode: 'insensitive' } },
      { phone: { contains: params.search, mode: 'insensitive' } },
      { companyName: { contains: params.search, mode: 'insensitive' } },
      { customerCode: { contains: params.search, mode: 'insensitive' } },
    ];
  }

  if (params.status) {
    where.status = params.status;
  }

  const orderBy: Prisma.CustomerOrderByWithRelationInput = {};
  const sortField = params.sortBy || 'createdAt';
  if (['name', 'customerCode', 'companyName', 'email', 'createdAt', 'status'].includes(sortField)) {
    (orderBy as Record<string, string>)[sortField] = params.sortOrder || 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy,
    }),
    prisma.customer.count({ where }),
  ]);

  return { customers, total };
}

export async function getCustomerById(id: string) {
  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      followUps: {
        orderBy: { followUpDate: 'desc' },
        take: 10,
        include: {
          assignedTo: { select: { id: true, name: true } },
        },
      },
      challans: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          items: true,
          createdBy: { select: { id: true, name: true } },
        },
      },
      invoices: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
    },
  });

  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer not found', 404);
  }

  return customer;
}

export async function updateCustomer(
  id: string,
  data: Partial<{
    name: string;
    email: string;
    phone: string;
    companyName: string;
    billingAddress: string;
    shippingAddress: string;
    city: string;
    state: string;
    country: string;
    postalCode: string;
    gstNumber: string;
    notes: string;
    status: CustomerStatus;
  }>,
  userId: string
) {
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) {
    throw new AppError('NOT_FOUND', 'Customer not found', 404);
  }

  const updated = await prisma.customer.update({
    where: { id },
    data,
  });

  await prisma.auditLog.create({
    data: {
      userId,
      action: 'UPDATE_CUSTOMER',
      entityType: 'Customer',
      entityId: id,
      metadata: { changes: data },
    },
  });

  return updated;
}

export async function getCustomerSelect() {
  return prisma.customer.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true, name: true, customerCode: true, companyName: true },
    orderBy: { name: 'asc' },
  });
}
