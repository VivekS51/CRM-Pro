'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/components/providers';
import { hasPermission } from '@/lib/permissions/roles';
import type { Permission } from '@/lib/permissions/roles';
import type { Role } from '@prisma/client';
import {
  LayoutDashboard,
  Users,
  Package,
  Warehouse,
  FileText,
  Receipt,
  CalendarClock,
  UserCog,
  ScrollText,
  Settings,
} from 'lucide-react';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Users,
  Package,
  Warehouse,
  FileText,
  Receipt,
  CalendarClock,
  UserCog,
  ScrollText,
  Settings,
};

interface NavItem {
  label: string;
  href: string;
  icon: string;
  permission: Permission;
}

const navItems: NavItem[] = [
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

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();

  const filteredItems = navItems.filter((item) =>
    user ? hasPermission(user.role as Role, item.permission) : false
  );

  return (
    <aside
      className="absolute left-0 top-0 bottom-0 flex flex-col z-40"
      style={{
        width: 'var(--sidebar-width)',
        backgroundColor: 'transparent',
      }}
    >
      {/* Brand */}
      <div
        className="flex items-center gap-4 px-8 pt-8 pb-4"
        style={{
          height: 'var(--topbar-height)',
        }}
      >
        <div
          className="w-10 h-10 rounded-[14px] flex items-center justify-center shadow-lg"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <LayoutDashboard className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            CRM Pro
          </h1>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-6 px-4">
        <ul className="space-y-2">
          {filteredItems.map((item) => {
            const Icon = iconMap[item.icon] || LayoutDashboard;
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + '/');

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex items-center gap-4 px-4 py-3.5 rounded-2xl text-[15px] font-semibold transition-all duration-300"
                  style={{
                    backgroundColor: isActive ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                    color: isActive ? '#ffffff' : 'var(--text-secondary)',
                    boxShadow: isActive ? 'inset 0 1px 0 rgba(255,255,255,0.1)' : 'none',
                    border: isActive ? '1px solid rgba(255,255,255,0.05)' : '1px solid transparent',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)';
                      (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
                      (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)';
                    }
                  }}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* User info at bottom */}
      <div className="p-6 pb-8">
        <div className="flex items-center gap-3 p-3 rounded-2xl transition-colors hover:bg-white/10 cursor-pointer">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold text-white shadow-md"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              {user?.name}
            </p>
            <p className="text-xs font-medium truncate opacity-70" style={{ color: 'var(--text-secondary)' }}>
              {user?.role}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
