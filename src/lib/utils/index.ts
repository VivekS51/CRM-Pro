import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isAfter, isBefore, startOfDay } from 'date-fns';

/**
 * Merge Tailwind CSS classes with conflict resolution
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency value
 */
export function formatCurrency(amount: number | string, currency = 'INR'): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Format date for display
 */
export function formatDate(date: Date | string, formatStr = 'dd MMM yyyy'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, formatStr);
}

/**
 * Format date-time for display
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd MMM yyyy, hh:mm a');
}

/**
 * Format relative time
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return formatDistanceToNow(d, { addSuffix: true });
}

/**
 * Check if a date is overdue (past today)
 */
export function isOverdue(date: Date | string): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  return isBefore(startOfDay(d), startOfDay(new Date()));
}

/**
 * Check if a date is upcoming (within next N days)
 */
export function isUpcoming(date: Date | string, days = 7): boolean {
  const d = typeof date === 'string' ? new Date(date) : date;
  const today = startOfDay(new Date());
  const futureDate = new Date(today);
  futureDate.setDate(futureDate.getDate() + days);
  return isAfter(d, today) && isBefore(d, futureDate);
}

/**
 * Generate customer code (CUST-XXXX)
 */
export function generateCustomerCode(sequence: number): string {
  return `CUST-${String(sequence).padStart(4, '0')}`;
}

/**
 * Generate challan number (CH-XXXXXX)
 */
export function generateChallanNumber(sequence: number): string {
  return `CH-${String(sequence).padStart(6, '0')}`;
}

/**
 * Generate invoice number (INV-XXXXXX)
 */
export function generateInvoiceNumber(sequence: number): string {
  return `INV-${String(sequence).padStart(6, '0')}`;
}

/**
 * Parse pagination params from URL search params
 */
export function parsePaginationParams(searchParams: URLSearchParams) {
  return {
    page: parseInt(searchParams.get('page') || '1', 10),
    pageSize: parseInt(searchParams.get('pageSize') || '20', 10),
    search: searchParams.get('search') || undefined,
    sortBy: searchParams.get('sortBy') || undefined,
    sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
  };
}

/**
 * Build Prisma skip/take from pagination params
 */
export function buildPrismaQuery(params: { page: number; pageSize: number }) {
  return {
    skip: (params.page - 1) * params.pageSize,
    take: params.pageSize,
  };
}

/**
 * Get stock status label
 */
export function getStockStatus(currentStock: number, minimumStock: number): 'ok' | 'low' | 'out' {
  if (currentStock === 0) return 'out';
  if (currentStock <= minimumStock) return 'low';
  return 'ok';
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}
