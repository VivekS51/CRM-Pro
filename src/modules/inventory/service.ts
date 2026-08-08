import { prisma } from '@/lib/db/prisma';
import { AppError, InsufficientStockError } from '@/lib/errors/app-error';
import { Prisma, StockMovementType, StockReferenceType } from '@prisma/client';

/**
 * Adjust stock for a product. Uses a transaction with row-level locking
 * to prevent race conditions.
 */
export async function adjustStock(
  data: {
    productId: string;
    type: StockMovementType;
    quantity: number;
    reason: string;
  },
  userId: string
) {
  return prisma.$transaction(async (tx) => {
    // Lock the product row for update
    const products = await tx.$queryRaw<Array<{
      id: string;
      name: string;
      sku: string;
      current_stock: number;
    }>>`
      SELECT id, name, sku, current_stock 
      FROM products 
      WHERE id = ${data.productId} 
      FOR UPDATE
    `;

    const product = products[0];
    if (!product) {
      throw new AppError('NOT_FOUND', 'Product not found', 404);
    }

    const previousStock = product.current_stock;
    let newStock: number;

    switch (data.type) {
      case 'IN':
        newStock = previousStock + data.quantity;
        break;
      case 'OUT':
        newStock = previousStock - data.quantity;
        if (newStock < 0) {
          throw new InsufficientStockError(product.name, previousStock, data.quantity);
        }
        break;
      case 'ADJUSTMENT':
        // Adjustment sets absolute quantity difference
        newStock = data.quantity;
        break;
      default:
        throw new AppError('VALIDATION_ERROR', 'Invalid movement type', 400);
    }

    // Update product stock
    await tx.product.update({
      where: { id: data.productId },
      data: { currentStock: newStock },
    });

    // Create stock movement record
    const movement = await tx.stockMovement.create({
      data: {
        productId: data.productId,
        type: data.type,
        quantity: data.type === 'ADJUSTMENT' ? Math.abs(newStock - previousStock) : data.quantity,
        previousStock,
        newStock,
        referenceType: 'MANUAL',
        reason: data.reason,
        createdById: userId,
      },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    // Audit log
    await tx.auditLog.create({
      data: {
        userId,
        action: 'STOCK_ADJUSTMENT',
        entityType: 'Product',
        entityId: data.productId,
        metadata: {
          type: data.type,
          quantity: data.quantity,
          previousStock,
          newStock,
          reason: data.reason,
        },
      },
    });

    return movement;
  });
}

/**
 * Deduct stock for a challan confirmation. Called within a larger transaction.
 */
export async function deductStockForChallan(
  tx: Prisma.TransactionClient,
  items: Array<{
    productId: string;
    quantity: number;
  }>,
  challanId: string,
  userId: string
) {
  for (const item of items) {
    // Lock the product row
    const products = await tx.$queryRaw<Array<{
      id: string;
      name: string;
      sku: string;
      current_stock: number;
    }>>`
      SELECT id, name, sku, current_stock 
      FROM products 
      WHERE id = ${item.productId} 
      FOR UPDATE
    `;

    const product = products[0];
    if (!product) {
      throw new AppError('NOT_FOUND', `Product not found: ${item.productId}`, 404);
    }

    const newStock = product.current_stock - item.quantity;
    if (newStock < 0) {
      throw new InsufficientStockError(product.name, product.current_stock, item.quantity);
    }

    // Update stock
    await tx.product.update({
      where: { id: item.productId },
      data: { currentStock: newStock },
    });

    // Create movement record
    await tx.stockMovement.create({
      data: {
        productId: item.productId,
        type: 'OUT',
        quantity: item.quantity,
        previousStock: product.current_stock,
        newStock,
        referenceType: 'CHALLAN',
        referenceId: challanId,
        reason: `Challan confirmation`,
        createdById: userId,
      },
    });
  }
}

/**
 * Restore stock for a challan cancellation. Called within a larger transaction.
 */
export async function restoreStockForChallan(
  tx: Prisma.TransactionClient,
  items: Array<{
    productId: string;
    quantity: number;
  }>,
  challanId: string,
  userId: string
) {
  for (const item of items) {
    // Lock the product row
    const products = await tx.$queryRaw<Array<{
      id: string;
      name: string;
      current_stock: number;
    }>>`
      SELECT id, name, current_stock 
      FROM products 
      WHERE id = ${item.productId} 
      FOR UPDATE
    `;

    const product = products[0];
    if (!product) {
      throw new AppError('NOT_FOUND', `Product not found: ${item.productId}`, 404);
    }

    const newStock = product.current_stock + item.quantity;

    // Update stock
    await tx.product.update({
      where: { id: item.productId },
      data: { currentStock: newStock },
    });

    // Create reverse movement
    await tx.stockMovement.create({
      data: {
        productId: item.productId,
        type: 'IN',
        quantity: item.quantity,
        previousStock: product.current_stock,
        newStock,
        referenceType: 'CHALLAN',
        referenceId: challanId,
        reason: `Challan cancellation - stock restored`,
        createdById: userId,
      },
    });
  }
}

/**
 * Get stock movements with pagination and filters
 */
export async function getStockMovements(params: {
  page: number;
  pageSize: number;
  productId?: string;
  type?: StockMovementType;
  referenceType?: StockReferenceType;
}) {
  const where: Prisma.StockMovementWhereInput = {};

  if (params.productId) where.productId = params.productId;
  if (params.type) where.type = params.type;
  if (params.referenceType) where.referenceType = params.referenceType;

  const [movements, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, name: true, sku: true } },
        createdBy: { select: { id: true, name: true } },
      },
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return { movements, total };
}

/**
 * Get inventory overview - all products with stock status
 */
export async function getInventoryOverview(params: {
  page: number;
  pageSize: number;
  search?: string;
  stockStatus?: 'ok' | 'low' | 'out';
}) {
  const where: Prisma.ProductWhereInput = { isActive: true };

  if (params.search) {
    where.OR = [
      { name: { contains: params.search, mode: 'insensitive' } },
      { sku: { contains: params.search, mode: 'insensitive' } },
    ];
  }

  if (params.stockStatus === 'out') {
    where.currentStock = 0;
  } else if (params.stockStatus === 'low') {
    where.currentStock = { gt: 0 };
    where.AND = [
      {
        currentStock: {
          lte: prisma.product.fields.minimumStock,
        },
      },
    ];
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        sku: true,
        name: true,
        category: true,
        unit: true,
        currentStock: true,
        minimumStock: true,
        costPrice: true,
        sellingPrice: true,
      },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy: { currentStock: 'asc' },
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total };
}
