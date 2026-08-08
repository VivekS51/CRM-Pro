import { prisma } from '@/lib/db/prisma';
import { AppError } from '@/lib/errors/app-error';
import { Prisma, InvoiceStatus } from '@prisma/client';
import Decimal from 'decimal.js';

/**
 * Generate the next sequential invoice number, server-side only.
 */
async function generateInvoiceNumber(tx: Prisma.TransactionClient): Promise<string> {
  const last = await tx.invoice.findFirst({
    orderBy: { invoiceNumber: 'desc' },
    select: { invoiceNumber: true },
  });

  let nextSeq = 1;
  if (last) {
    const match = last.invoiceNumber.match(/INV-(\d+)/);
    if (match) {
      nextSeq = parseInt(match[1], 10) + 1;
    }
  }

  return `INV-${String(nextSeq).padStart(6, '0')}`;
}

/**
 * Create an invoice from a confirmed challan.
 * Copies all product snapshots and recalculates totals server-side.
 */
export async function createInvoiceFromChallan(
  challanId: string,
  data: {
    invoiceDate?: string;
    notes?: string;
    discountAmount?: number;
    items?: Array<{
      challanItemId: string;
      taxRate?: number;
      discount?: number;
    }>;
  },
  userId: string
) {
  return prisma.$transaction(async (tx) => {
    // Get the challan
    const challan = await tx.salesChallan.findUnique({
      where: { id: challanId },
      include: {
        items: true,
        customer: { select: { id: true, name: true } },
      },
    });

    if (!challan) {
      throw new AppError('NOT_FOUND', 'Challan not found', 404);
    }

    // Only confirmed challans can generate invoices
    if (challan.status !== 'CONFIRMED') {
      throw new AppError(
        'VALIDATION_ERROR',
        'Invoice can only be generated from a confirmed challan',
        400
      );
    }

    // Check for existing invoice
    const existingInvoice = await tx.invoice.findUnique({
      where: { challanId },
    });

    if (existingInvoice) {
      throw new AppError(
        'DUPLICATE_RESOURCE',
        `Invoice ${existingInvoice.invoiceNumber} already exists for this challan`,
        409
      );
    }

    // Build invoice items with server-side calculations
    const invoiceItems = challan.items.map((challanItem) => {
      // Find custom tax/discount from input if provided
      const customItem = data.items?.find(
        (i) => i.challanItemId === challanItem.id
      );

      const quantity = new Decimal(challanItem.quantity);
      const unitPrice = new Decimal(challanItem.unitPrice.toString());
      const discount = new Decimal(customItem?.discount ?? 0);
      const taxRate = new Decimal(customItem?.taxRate ?? 18); // Default 18% GST

      // lineTotal = (quantity × unitPrice) - discount
      const subtotalLine = quantity.mul(unitPrice);
      const lineAfterDiscount = subtotalLine.minus(discount);

      // taxAmount = lineAfterDiscount × (taxRate / 100)
      const taxAmount = lineAfterDiscount.mul(taxRate.div(100));

      // lineTotal = lineAfterDiscount + taxAmount
      const lineTotal = lineAfterDiscount.plus(taxAmount);

      return {
        productId: challanItem.productId,
        productNameSnapshot: challanItem.productNameSnapshot,
        skuSnapshot: challanItem.skuSnapshot,
        quantity: challanItem.quantity,
        unit: challanItem.unit,
        unitPrice: challanItem.unitPrice,
        discount: discount.toNumber(),
        taxRate: taxRate.toNumber(),
        taxAmount: taxAmount.toDecimalPlaces(2).toNumber(),
        lineTotal: lineTotal.toDecimalPlaces(2).toNumber(),
      };
    });

    // Calculate totals server-side
    const subtotal = invoiceItems.reduce(
      (sum, item) => sum.plus(new Decimal(item.quantity).mul(new Decimal(item.unitPrice.toString()))),
      new Decimal(0)
    );

    const totalTax = invoiceItems.reduce(
      (sum, item) => sum.plus(new Decimal(item.taxAmount)),
      new Decimal(0)
    );

    const totalDiscount = new Decimal(data.discountAmount ?? 0).plus(
      invoiceItems.reduce((sum, item) => sum.plus(new Decimal(item.discount)), new Decimal(0))
    );

    const grandTotal = subtotal.minus(totalDiscount).plus(totalTax);

    // Generate invoice number
    const invoiceNumber = await generateInvoiceNumber(tx);

    // Create invoice
    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber,
        challanId,
        customerId: challan.customerId,
        invoiceDate: data.invoiceDate ? new Date(data.invoiceDate) : new Date(),
        status: 'DRAFT',
        subtotal: subtotal.toDecimalPlaces(2).toNumber(),
        taxAmount: totalTax.toDecimalPlaces(2).toNumber(),
        discountAmount: totalDiscount.toDecimalPlaces(2).toNumber(),
        grandTotal: grandTotal.toDecimalPlaces(2).toNumber(),
        notes: data.notes,
        createdById: userId,
        items: {
          create: invoiceItems,
        },
      },
      include: {
        customer: true,
        challan: { select: { id: true, challanNumber: true } },
        createdBy: { select: { id: true, name: true } },
        items: true,
      },
    });

    // Audit log
    await tx.auditLog.create({
      data: {
        userId,
        action: 'CREATE_INVOICE',
        entityType: 'Invoice',
        entityId: invoice.id,
        metadata: {
          invoiceNumber,
          challanNumber: challan.challanNumber,
          grandTotal: grandTotal.toDecimalPlaces(2).toNumber(),
        },
      },
    });

    return invoice;
  });
}

/**
 * Issue a draft invoice.
 */
export async function issueInvoice(id: string, userId: string) {
  const invoice = await prisma.invoice.findUnique({ where: { id } });

  if (!invoice) {
    throw new AppError('NOT_FOUND', 'Invoice not found', 404);
  }

  if (invoice.status !== 'DRAFT') {
    throw new AppError('INVALID_STATUS_TRANSITION', `Cannot issue invoice from ${invoice.status} status`, 422);
  }

  return prisma.invoice.update({
    where: { id },
    data: { status: 'ISSUED' },
    include: {
      customer: true,
      challan: { select: { id: true, challanNumber: true } },
      items: true,
    },
  });
}

/**
 * Cancel an invoice. Does NOT affect stock (stock is managed by challans).
 */
export async function cancelInvoice(id: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUnique({ where: { id } });

    if (!invoice) {
      throw new AppError('NOT_FOUND', 'Invoice not found', 404);
    }

    if (invoice.status === 'CANCELLED') {
      throw new AppError('INVALID_STATUS_TRANSITION', 'Invoice is already cancelled', 422);
    }

    const cancelled = await tx.invoice.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: {
        customer: true,
        challan: { select: { id: true, challanNumber: true } },
        items: true,
      },
    });

    await tx.auditLog.create({
      data: {
        userId,
        action: 'CANCEL_INVOICE',
        entityType: 'Invoice',
        entityId: id,
        metadata: {
          invoiceNumber: invoice.invoiceNumber,
          previousStatus: invoice.status,
        },
      },
    });

    return cancelled;
  });
}

/**
 * Get invoices with pagination and filters.
 */
export async function getInvoices(params: {
  page: number;
  pageSize: number;
  search?: string;
  status?: InvoiceStatus;
  customerId?: string;
}) {
  const where: Prisma.InvoiceWhereInput = {};

  if (params.search) {
    where.OR = [
      { invoiceNumber: { contains: params.search, mode: 'insensitive' } },
      { customer: { name: { contains: params.search, mode: 'insensitive' } } },
    ];
  }

  if (params.status) where.status = params.status;
  if (params.customerId) where.customerId = params.customerId;

  const [invoices, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, customerCode: true } },
        challan: { select: { id: true, challanNumber: true } },
        createdBy: { select: { id: true, name: true } },
      },
    }),
    prisma.invoice.count({ where }),
  ]);

  return { invoices, total };
}

/**
 * Get a single invoice by ID with full details.
 */
export async function getInvoiceById(id: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      customer: true,
      challan: {
        select: { id: true, challanNumber: true, challanDate: true, status: true },
      },
      createdBy: { select: { id: true, name: true } },
      items: true,
    },
  });

  if (!invoice) {
    throw new AppError('NOT_FOUND', 'Invoice not found', 404);
  }

  return invoice;
}
