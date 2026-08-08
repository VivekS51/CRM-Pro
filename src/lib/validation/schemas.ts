import { z } from 'zod';

// ─── COMMON SCHEMAS ──────────────────────────────────────────────────────────────

export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export const idParamSchema = z.object({
  id: z.string().cuid(),
});

// ─── AUTH SCHEMAS ────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100)
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
      'Password must contain at least one uppercase, one lowercase, and one number'
    ),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES', 'INVENTORY', 'VIEWER']),
});

// ─── CUSTOMER SCHEMAS ────────────────────────────────────────────────────────────

export const createCustomerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(20).optional().or(z.literal('')),
  companyName: z.string().max(200).optional().or(z.literal('')),
  billingAddress: z.string().max(500).optional().or(z.literal('')),
  shippingAddress: z.string().max(500).optional().or(z.literal('')),
  city: z.string().max(100).optional().or(z.literal('')),
  state: z.string().max(100).optional().or(z.literal('')),
  country: z.string().max(100).optional(),
  postalCode: z.string().max(10).optional().or(z.literal('')),
  gstNumber: z.string().max(20).optional().or(z.literal('')),
  notes: z.string().max(1000).optional().or(z.literal('')),
});

export const updateCustomerSchema = createCustomerSchema.partial().extend({
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

// ─── FOLLOW-UP SCHEMAS ──────────────────────────────────────────────────────────

export const createFollowUpSchema = z.object({
  customerId: z.string().cuid('Invalid customer ID'),
  title: z.string().min(2, 'Title must be at least 2 characters').max(200),
  description: z.string().max(1000).optional().or(z.literal('')),
  followUpDate: z.string().datetime({ offset: true }).or(z.string().date()),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
});

export const updateFollowUpSchema = z.object({
  title: z.string().min(2).max(200).optional(),
  description: z.string().max(1000).optional(),
  followUpDate: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'CANCELLED']).optional(),
});

// ─── PRODUCT SCHEMAS ─────────────────────────────────────────────────────────────

export const createProductSchema = z.object({
  sku: z
    .string()
    .min(2, 'SKU must be at least 2 characters')
    .max(50)
    .regex(/^[A-Za-z0-9-_]+$/, 'SKU can only contain letters, numbers, hyphens, and underscores'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  description: z.string().max(1000).optional().or(z.literal('')),
  category: z.string().max(100).optional().or(z.literal('')),
  unit: z.enum(['PCS', 'BOX', 'KG', 'LITER', 'METER', 'SET', 'OTHER']),
  sellingPrice: z.number().min(0, 'Selling price must be non-negative'),
  costPrice: z.number().min(0, 'Cost price must be non-negative'),
  minimumStock: z.number().int().min(0, 'Minimum stock must be non-negative'),
});

export const updateProductSchema = createProductSchema.partial().extend({
  isActive: z.boolean().optional(),
});

// ─── INVENTORY SCHEMAS ───────────────────────────────────────────────────────────

export const stockAdjustmentSchema = z.object({
  productId: z.string().cuid('Invalid product ID'),
  type: z.enum(['IN', 'OUT', 'ADJUSTMENT']),
  quantity: z.number().int().positive('Quantity must be positive'),
  reason: z.string().min(2, 'Reason is required').max(500),
});

// ─── CHALLAN SCHEMAS ─────────────────────────────────────────────────────────────

export const challanItemSchema = z.object({
  productId: z.string().cuid('Invalid product ID'),
  quantity: z.number().int().positive('Quantity must be greater than 0'),
  unitPrice: z.number().min(0, 'Price must be non-negative'),
});

export const createChallanSchema = z.object({
  customerId: z.string().cuid('Invalid customer ID'),
  challanDate: z.string().date('Invalid date format'),
  notes: z.string().max(1000).optional().or(z.literal('')),
  items: z
    .array(challanItemSchema)
    .min(1, 'At least one item is required'),
});

export const updateChallanSchema = z.object({
  customerId: z.string().cuid('Invalid customer ID').optional(),
  challanDate: z.string().date('Invalid date format').optional(),
  notes: z.string().max(1000).optional(),
  items: z
    .array(challanItemSchema)
    .min(1, 'At least one item is required')
    .optional(),
});

// ─── INVOICE SCHEMAS ─────────────────────────────────────────────────────────────

export const createInvoiceFromChallanSchema = z.object({
  invoiceDate: z.string().date('Invalid date format').optional(),
  notes: z.string().max(1000).optional().or(z.literal('')),
  discountAmount: z.number().min(0),
  items: z
    .array(
      z.object({
        challanItemId: z.string(),
        taxRate: z.number().min(0).max(100),
        discount: z.number().min(0),
      })
    )
    .optional(),
});

// ─── USER SCHEMAS ────────────────────────────────────────────────────────────────

export const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'SALES', 'INVENTORY', 'VIEWER']).optional(),
  isActive: z.boolean().optional(),
});

// ─── SETTINGS SCHEMAS ────────────────────────────────────────────────────────────

export const companySettingsSchema = z.object({
  companyName: z.string().min(2, 'Company name is required').max(200),
  address: z.string().max(500).optional().or(z.literal('')),
  city: z.string().max(100).optional().or(z.literal('')),
  state: z.string().max(100).optional().or(z.literal('')),
  country: z.string().max(100).optional(),
  postalCode: z.string().max(10).optional().or(z.literal('')),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  gstNumber: z.string().optional(),
  invoiceFooter: z.string().optional(),
  logoUrl: z.string().url().optional().or(z.literal('')),
});
