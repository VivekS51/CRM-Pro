'use client';

import { useAuth } from '@/components/providers';
import { usePathname } from 'next/navigation';
import { LogOut, ChevronRight } from 'lucide-react';
import Link from 'next/link';

function getBreadcrumbs(pathname: string) {
  const segments = pathname.split('/').filter(Boolean);
  const crumbs: Array<{ label: string; href: string }> = [];

  let currentPath = '';
  for (const segment of segments) {
    currentPath += `/${segment}`;
    // Skip IDs in breadcrumbs
    if (segment.length > 20) continue;

    const label = segment
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    crumbs.push({ label, href: currentPath });
  }

  return crumbs;
}

export function Topbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const breadcrumbs = getBreadcrumbs(pathname);

  return (
    <header
      className="absolute right-0 top-0 left-0 z-30 flex items-center justify-between px-8"
      style={{
        height: 'var(--topbar-height)',
        backgroundColor: 'transparent',
      }}
    >
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
        {breadcrumbs.map((crumb, i) => (
          <span key={crumb.href} className="flex items-center gap-1.5">
            {i > 0 && (
              <ChevronRight className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
            )}
            {i === breadcrumbs.length - 1 ? (
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="hover:underline"
                style={{ color: 'var(--text-muted)' }}
              >
                {crumb.label}
              </Link>
            )}
          </span>
        ))}
      </nav>

      {/* Actions */}
      <div className="flex items-center gap-4">
        <span className="text-xs px-2.5 py-1 rounded-md font-medium" style={{
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          color: 'var(--accent-primary-hover)',
        }}>
          {user?.role}
        </span>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg transition-colors"
          style={{ color: 'var(--text-muted)' }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLElement).style.color = 'var(--accent-danger)';
            (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
            (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
          }}
          aria-label="Sign out"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
}
