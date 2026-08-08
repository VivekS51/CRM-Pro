import { Role } from '@prisma/client';

// Permission actions for each module
export type Permission =
  // User management
  | 'users:read'
  | 'users:create'
  | 'users:update'
  | 'users:delete'
  // Customers
  | 'customers:read'
  | 'customers:create'
  | 'customers:update'
  | 'customers:delete'
  // Follow-ups
  | 'followups:read'
  | 'followups:create'
  | 'followups:update'
  | 'followups:delete'
  // Products
  | 'products:read'
  | 'products:create'
  | 'products:update'
  | 'products:delete'
  // Inventory
  | 'inventory:read'
  | 'inventory:adjust'
  | 'inventory:movements'
  // Challans
  | 'challans:read'
  | 'challans:create'
  | 'challans:update'
  | 'challans:confirm'
  | 'challans:cancel'
  // Invoices
  | 'invoices:read'
  | 'invoices:create'
  | 'invoices:cancel'
  // Dashboard
  | 'dashboard:read'
  // Audit Logs
  | 'audit:read'
  // Settings
  | 'settings:read'
  | 'settings:update';

// Role → Permission matrix
const rolePermissions: Record<Role, Permission[]> = {
  ADMIN: [
    'users:read', 'users:create', 'users:update', 'users:delete',
    'customers:read', 'customers:create', 'customers:update', 'customers:delete',
    'followups:read', 'followups:create', 'followups:update', 'followups:delete',
    'products:read', 'products:create', 'products:update', 'products:delete',
    'inventory:read', 'inventory:adjust', 'inventory:movements',
    'challans:read', 'challans:create', 'challans:update', 'challans:confirm', 'challans:cancel',
    'invoices:read', 'invoices:create', 'invoices:cancel',
    'dashboard:read',
    'audit:read',
    'settings:read', 'settings:update',
  ],

  MANAGER: [
    'customers:read', 'customers:create', 'customers:update', 'customers:delete',
    'followups:read', 'followups:create', 'followups:update', 'followups:delete',
    'products:read', 'products:create', 'products:update', 'products:delete',
    'inventory:read', 'inventory:adjust', 'inventory:movements',
    'challans:read', 'challans:create', 'challans:update', 'challans:confirm', 'challans:cancel',
    'invoices:read', 'invoices:create', 'invoices:cancel',
    'dashboard:read',
    'settings:read',
  ],

  SALES: [
    'customers:read', 'customers:create', 'customers:update',
    'followups:read', 'followups:create', 'followups:update',
    'products:read',
    'inventory:read',
    'challans:read', 'challans:create', 'challans:update', 'challans:confirm',
    'invoices:read', 'invoices:create',
    'dashboard:read',
  ],

  INVENTORY: [
    'products:read', 'products:create', 'products:update',
    'inventory:read', 'inventory:adjust', 'inventory:movements',
    'challans:read',
    'dashboard:read',
  ],

  VIEWER: [
    'customers:read',
    'followups:read',
    'products:read',
    'inventory:read',
    'challans:read',
    'invoices:read',
    'dashboard:read',
  ],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) ?? false;
}

export function hasAnyPermission(role: Role, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(role, p));
}

export function hasAllPermissions(role: Role, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(role, p));
}

export function getPermissions(role: Role): Permission[] {
  return rolePermissions[role] ?? [];
}

// Navigation items filtered by role
export interface NavItem {
  label: string;
  href: string;
  icon: string;
  permission: Permission;
}

export const navigationItems: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard', permission: 'dashboard:read' },
  { label: 'Customers', href: '/customers', icon: 'Users', permission: 'customers:read' },
  { label: 'Products', href: '/products', icon: 'Package', permission: 'products:read' },
  { label: 'Inventory', href: '/inventory', icon: 'Warehouse', permission: 'inventory:read' },
  { label: 'Challans', href: '/challans', icon: 'FileText', permission: 'challans:read' },
  { label: 'Invoices', href: '/invoices', icon: 'Receipt', permission: 'invoices:read' },
  { label: 'Follow-ups', href: '/follow-ups', icon: 'CalendarClock', permission: 'followups:read' },
  { label: 'Users', href: '/users', icon: 'UserCog', permission: 'users:read' },
  { label: 'Audit Logs', href: '/audit-logs', icon: 'ScrollText', permission: 'audit:read' },
  { label: 'Settings', href: '/settings', icon: 'Settings', permission: 'settings:read' },
];

export function getNavItemsForRole(role: Role): NavItem[] {
  return navigationItems.filter((item) => hasPermission(role, item.permission));
}
