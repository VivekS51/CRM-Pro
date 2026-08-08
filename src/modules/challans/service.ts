import { prisma } from '@/lib/db/prisma';
import { AppError, InvalidStatusTransitionError } from '@/lib/errors/app-error';
import { Prisma, ChallanStatus } from '@prisma/client';
import { deductStockForChallan, restoreStockForChallan } from '@/modules/inventory/service';

// Valid status transitions
const VALID_TRANSITIONS: Record<ChallanStatus, ChallanStatus[]> = {
  DRAFT: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['CANCELLED'],
  CANCELLED: [],
};

/**
 * Generate the next sequential challan number, server-side only.
 */
async function generateChallanNumber(tx: Prisma.TransactionClient): Promise<string> {
  const last = await tx.salesChallan.findFirst({
    orderBy: { challanNumber: 'desc' },
    select: { challanNumber: true },
  });

  let nextSeq = 1;
  if (last) {
    const match = last.challanNumber.match(/CH-(\d+)/);
    if (match) {
      nextSeq = parseInt(match[1], 10) + 1;
    }
  }

  return `CH-${String(nextSeq).padStart(6, '0')}`;
}

/**
 * Create a new draft challan with product snapshots.
 */
export async function createChallan(
  data: {
    customerId: string;
    challanDate: string;
    notes?: string;
    items: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
    }>;
  },
  userId: string
) {
  return prisma.$transaction(async (tx) => {
    // Validate customer
    const customer = await tx.customer.findUnique({
      where: { id: data.customerId },
      select: { id: true, status: true },
    });

    if (!customer) {
      throw new AppError('NOT_FOUND', 'Customer not found', 404);
    }

    if (customer.status !== 'ACTIVE') {
      throw new AppError('VALIDATION_ERROR', 'Customer is not active', 400);
    }

    // Validate and snapshot products
    const itemsWithSnapshots = [];
    for (const item of data.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { id: true, name: true, sku: true, unit: true, sellingPrice: true, isActive: true },
      });

      if (!product) {
        throw new AppError('NOT_FOUND', `Product not found: ${item.productId}`, 404);
      }

      if (!product.isActive) {
        throw new AppError('VALIDATION_ERROR', `Product "${product.name}" is not active`, 400);
      }

      itemsWithSnapshots.push({
        productId: product.id,
        productNameSnapshot: product.name,
        skuSnapshot: product.sku,
        quantity: item.quantity,
        unit: product.unit,
        unitPrice: item.unitPrice,
      });
    }

    // Generate challan number
    const challanNumber = await generateChallanNumber(tx);

    // Create challan with items
    const challan = await tx.salesChallan.create({
      data: {
        challanNumber,
        customerId: data.customerId,
        challanDate: new Date(data.challanDate),
        status: 'DRAFT',
        notes: data.notes,
        createdById: userId,
        items: {
          create: itemsWithSnapshots,
        },
      },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        createdBy: { select: { id: true, name: true } },
        items: {
          include: {
            product: { select: { id: true, currentStock: true } },
          },
        },
      },
    });

    // Audit log
    await tx.auditLog.create({
      data: {
        userId,
        action: 'CREATE_CHALLAN',
        entityType: 'SalesChallan',
        entityId: challan.id,
        metadata: { challanNumber, customerId: data.customerId, itemCount: data.items.length },
      },
    });

    return challan;
  });
}

/**
 * Update a draft challan. Only drafts can be updated.
 */
export async function updateChallan(
  id: string,
  data: {
    customerId?: string;
    challanDate?: string;
    notes?: string;
    items?: Array<{
      productId: string;
      quantity: number;
      unitPrice: number;
    }>;
  },
  userId: string
) {
  return prisma.$transaction(async (tx) => {
    const challan = await tx.salesChallan.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!challan) {
      throw new AppError('NOT_FOUND', 'Challan not found', 404);
    }

    if (challan.status !== 'DRAFT') {
      throw new AppError('VALIDATION_ERROR', 'Only draft challans can be edited', 400);
    }

    // If items are being updated, delete old and create new
    if (data.items) {
      await tx.salesChallanItem.deleteMany({ where: { challanId: id } });

      const itemsWithSnapshots = [];
      for (const item of data.items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
          select: { id: true, name: true, sku: true, unit: true, isActive: true },
        });

        if (!product || !product.isActive) {
          throw new AppError('VALIDATION_ERROR', `Invalid or inactive product: ${item.productId}`, 400);
        }

        itemsWithSnapshots.push({
          challanId: id,
          productId: product.id,
          productNameSnapshot: product.name,
          skuSnapshot: product.sku,
          quantity: item.quantity,
          unit: product.unit,
          unitPrice: item.unitPrice,
        });
      }

      await tx.salesChallanItem.createMany({ data: itemsWithSnapshots });
    }

    const updated = await tx.salesChallan.update({
      where: { id },
      data: {
        customerId: data.customerId,
        challanDate: data.challanDate ? new Date(data.challanDate) : undefined,
        notes: data.notes,
      },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        createdBy: { select: { id: true, name: true } },
        items: {
          include: {
            product: { select: { id: true, currentStock: true } },
          },
        },
      },
    });

    return updated;
  });
}

/**
 * Confirm a challan. This is a critical business transaction that:
 * 1. Validates the challan is in DRAFT status
 * 2. Validates all products and quantities
 * 3. Checks stock availability
 * 4. Deducts stock atomically
 * 5. Creates stock movement records
 * 6. Updates challan status to CONFIRMED
 *
 * All within a single PostgreSQL transaction with row-level locking.
 */
export async function confirmChallan(id: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    // Get challan with items
    const challan = await tx.salesChallan.findUnique({
      where: { id },
      include: {
        items: true,
        customer: { select: { id: true, status: true } },
      },
    });

    if (!challan) {
      throw new AppError('NOT_FOUND', 'Challan not found', 404);
    }

    // Validate status transition
    if (!VALID_TRANSITIONS[challan.status]?.includes('CONFIRMED')) {
      throw new InvalidStatusTransitionError('Challan', challan.status, 'CONFIRMED');
    }

    // Validate customer is active
    if (challan.customer.status !== 'ACTIVE') {
      throw new AppError('VALIDATION_ERROR', 'Customer is not active', 400);
    }

    // Validate items exist
    if (challan.items.length === 0) {
      throw new AppError('VALIDATION_ERROR', 'Challan has no items', 400);
    }

    // Validate all products are still active
    for (const item of challan.items) {
      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { id: true, isActive: true, name: true },
      });

      if (!product || !product.isActive) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Product "${item.productNameSnapshot}" is no longer active`,
          400
        );
      }
    }

    // Deduct stock (with row-level locking)
    await deductStockForChallan(
      tx,
      challan.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
      challan.id,
      userId
    );

    // Update challan status
    const confirmed = await tx.salesChallan.update({
      where: { id },
      data: {
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        createdBy: { select: { id: true, name: true } },
        items: {
          include: {
            product: { select: { id: true, currentStock: true } },
          },
        },
      },
    });

    // Audit log
    await tx.auditLog.create({
      data: {
        userId,
        action: 'CONFIRM_CHALLAN',
        entityType: 'SalesChallan',
        entityId: id,
        metadata: {
          challanNumber: challan.challanNumber,
          itemCount: challan.items.length,
        },
      },
    });

    return confirmed;
  }, {
    // Increase timeout for complex transactions
    timeout: 15000,
    isolationLevel: 'Serializable',
  });
}

/**
 * Cancel a challan. If the challan was confirmed, restore stock.
 */
export async function cancelChallan(id: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const challan = await tx.salesChallan.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!challan) {
      throw new AppError('NOT_FOUND', 'Challan not found', 404);
    }

    // Validate status transition
    if (!VALID_TRANSITIONS[challan.status]?.includes('CANCELLED')) {
      throw new InvalidStatusTransitionError('Challan', challan.status, 'CANCELLED');
    }

    // If confirmed, restore stock
    if (challan.status === 'CONFIRMED') {
      await restoreStockForChallan(
        tx,
        challan.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
        challan.id,
        userId
      );
    }

    // Check if invoice exists for this challan
    const invoice = await tx.invoice.findUnique({
      where: { challanId: id },
    });

    if (invoice && invoice.status !== 'CANCELLED') {
      throw new AppError(
        'VALIDATION_ERROR',
        'Cannot cancel challan with an active invoice. Cancel the invoice first.',
        400
      );
    }

    const cancelled = await tx.salesChallan.update({
      where: { id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        createdBy: { select: { id: true, name: true } },
        items: true,
      },
    });

    // Audit log
    await tx.auditLog.create({
      data: {
        userId,
        action: 'CANCEL_CHALLAN',
        entityType: 'SalesChallan',
        entityId: id,
        metadata: {
          challanNumber: challan.challanNumber,
          previousStatus: challan.status,
        },
      },
    });

    return cancelled;
  }, {
    timeout: 15000,
  });
}

/**
 * Get challans with pagination and filters.
 */
export async function getChallans(params: {
  page: number;
  pageSize: number;
  search?: string;
  status?: ChallanStatus;
  customerId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) {
  const where: Prisma.SalesChallanWhereInput = {};

  if (params.search) {
    where.OR = [
      { challanNumber: { contains: params.search, mode: 'insensitive' } },
      { customer: { name: { contains: params.search, mode: 'insensitive' } } },
      { customer: { customerCode: { contains: params.search, mode: 'insensitive' } } },
    ];
  }

  if (params.status) where.status = params.status;
  if (params.customerId) where.customerId = params.customerId;

  const orderBy: Prisma.SalesChallanOrderByWithRelationInput = {};
  const sortField = params.sortBy || 'createdAt';
  if (['challanNumber', 'challanDate', 'status', 'createdAt'].includes(sortField)) {
    (orderBy as Record<string, string>)[sortField] = params.sortOrder || 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [challans, total] = await Promise.all([
    prisma.salesChallan.findMany({
      where,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy,
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        createdBy: { select: { id: true, name: true } },
        items: true,
        invoice: { select: { id: true, invoiceNumber: true, status: true } },
      },
    }),
    prisma.salesChallan.count({ where }),
  ]);

  return { challans, total };
}

/**
 * Get a single challan by ID with full details.
 */
export async function getChallanById(id: string) {
  const challan = await prisma.salesChallan.findUnique({
    where: { id },
    include: {
      customer: true,
      createdBy: { select: { id: true, name: true } },
      items: {
        include: {
          product: {
            select: { id: true, currentStock: true, isActive: true },
          },
        },
      },
      invoice: {
        select: { id: true, invoiceNumber: true, status: true, grandTotal: true },
      },
    },
  });

  if (!challan) {
    throw new AppError('NOT_FOUND', 'Challan not found', 404);
  }

  return challan;
}
