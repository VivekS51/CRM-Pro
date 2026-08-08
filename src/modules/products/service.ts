import { prisma } from '@/lib/db/prisma';
import { AppError } from '@/lib/errors/app-error';
import { Prisma, ProductUnit } from '@prisma/client';

export async function createProduct(
  data: {
    sku: string;
    name: string;
    description?: string;
    category?: string;
    unit?: ProductUnit;
    sellingPrice: number;
    costPrice?: number;
    minimumStock?: number;
  },
  userId: string
) {
  // Check for duplicate SKU
  const existing = await prisma.product.findUnique({
    where: { sku: data.sku.toUpperCase() },
  });

  if (existing) {
    throw new AppError('DUPLICATE_RESOURCE', `Product with SKU "${data.sku}" already exists`, 409);
  }

  const product = await prisma.product.create({
    data: {
      sku: data.sku.toUpperCase(),
      name: data.name,
      description: data.description,
      category: data.category,
      unit: data.unit || 'PCS',
      sellingPrice: data.sellingPrice,
      costPrice: data.costPrice || 0,
      minimumStock: data.minimumStock || 0,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId,
      action: 'CREATE_PRODUCT',
      entityType: 'Product',
      entityId: product.id,
      metadata: { sku: product.sku, name: product.name },
    },
  });

  return product;
}

export async function getProducts(params: {
  page: number;
  pageSize: number;
  search?: string;
  category?: string;
  isActive?: boolean;
  lowStock?: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}) {
  const where: Prisma.ProductWhereInput = {};

  if (params.search) {
    where.OR = [
      { name: { contains: params.search, mode: 'insensitive' } },
      { sku: { contains: params.search, mode: 'insensitive' } },
      { category: { contains: params.search, mode: 'insensitive' } },
    ];
  }

  if (params.category) {
    where.category = params.category;
  }

  if (params.isActive !== undefined) {
    where.isActive = params.isActive;
  }

  if (params.lowStock) {
    where.AND = [
      { isActive: true },
      {
        OR: [
          { currentStock: 0 },
          { currentStock: { lte: prisma.product.fields.minimumStock } },
        ],
      },
    ];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput = {};
  const sortField = params.sortBy || 'createdAt';
  if (['name', 'sku', 'category', 'sellingPrice', 'currentStock', 'createdAt'].includes(sortField)) {
    (orderBy as Record<string, string>)[sortField] = params.sortOrder || 'desc';
  } else {
    orderBy.createdAt = 'desc';
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      orderBy,
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total };
}

export async function getProductById(id: string) {
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      stockMovements: {
        orderBy: { createdAt: 'desc' },
        take: 20,
        include: {
          createdBy: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!product) {
    throw new AppError('NOT_FOUND', 'Product not found', 404);
  }

  return product;
}

export async function updateProduct(
  id: string,
  data: Partial<{
    sku: string;
    name: string;
    description: string;
    category: string;
    unit: ProductUnit;
    sellingPrice: number;
    costPrice: number;
    minimumStock: number;
    isActive: boolean;
  }>,
  userId: string
) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    throw new AppError('NOT_FOUND', 'Product not found', 404);
  }

  // Check SKU uniqueness if changing
  if (data.sku && data.sku.toUpperCase() !== product.sku) {
    const existing = await prisma.product.findUnique({
      where: { sku: data.sku.toUpperCase() },
    });
    if (existing) {
      throw new AppError('DUPLICATE_RESOURCE', `Product with SKU "${data.sku}" already exists`, 409);
    }
  }

  const updated = await prisma.product.update({
    where: { id },
    data: {
      ...data,
      sku: data.sku ? data.sku.toUpperCase() : undefined,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId,
      action: 'UPDATE_PRODUCT',
      entityType: 'Product',
      entityId: id,
      metadata: { changes: data },
    },
  });

  return updated;
}

export async function getProductSelect() {
  return prisma.product.findMany({
    where: { isActive: true },
    select: {
      id: true,
      sku: true,
      name: true,
      unit: true,
      sellingPrice: true,
      currentStock: true,
      minimumStock: true,
    },
    orderBy: { name: 'asc' },
  });
}

export async function getCategories() {
  const products = await prisma.product.findMany({
    where: { category: { not: null } },
    select: { category: true },
    distinct: ['category'],
    orderBy: { category: 'asc' },
  });

  return products.map((p) => p.category).filter(Boolean) as string[];
}
