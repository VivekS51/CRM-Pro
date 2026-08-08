export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'CRM Pro';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export const STOCK_STATUS = {
  OK: 'ok',
  LOW: 'low',
  OUT: 'out',
} as const;

export const STATUS_COLORS = {
  // Customer status
  ACTIVE: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  INACTIVE: 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400',

  // Challan status
  DRAFT: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  CONFIRMED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  CANCELLED: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',

  // Invoice status
  ISSUED: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',

  // Follow-up status
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  COMPLETED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',

  // Follow-up priority
  LOW: 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-400',
  MEDIUM: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  HIGH: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',

  // Stock status
  ok: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400',
  low: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400',
  out: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
} as const;

export const UNIT_LABELS: Record<string, string> = {
  PCS: 'Pieces',
  BOX: 'Boxes',
  KG: 'Kilograms',
  LITER: 'Liters',
  METER: 'Meters',
  SET: 'Sets',
  OTHER: 'Other',
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrator',
  MANAGER: 'Manager',
  SALES: 'Sales',
  INVENTORY: 'Inventory',
  VIEWER: 'Viewer',
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  LOGIN: 'Login',
  CREATE_CUSTOMER: 'Created Customer',
  UPDATE_CUSTOMER: 'Updated Customer',
  CREATE_PRODUCT: 'Created Product',
  UPDATE_PRODUCT: 'Updated Product',
  STOCK_ADJUSTMENT: 'Stock Adjustment',
  CREATE_CHALLAN: 'Created Challan',
  CONFIRM_CHALLAN: 'Confirmed Challan',
  CANCEL_CHALLAN: 'Cancelled Challan',
  CREATE_INVOICE: 'Created Invoice',
  CANCEL_INVOICE: 'Cancelled Invoice',
  USER_CREATED: 'Created User',
  ROLE_CHANGED: 'Changed User Role',
};
