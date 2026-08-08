import React from 'react';
import { FolderSearch } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center py-16 px-4 text-center rounded-xl border border-dashed animate-fade-in',
        className
      )}
      style={{
        borderColor: 'var(--border-default)',
        backgroundColor: 'var(--bg-tertiary)',
      }}
    >
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
        style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-muted)' }}
      >
        {icon || <FolderSearch className="w-8 h-8" />}
      </div>
      <h3 className="text-lg font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
        {title}
      </h3>
      <p className="text-sm max-w-sm mb-6" style={{ color: 'var(--text-muted)' }}>
        {description}
      </p>
      {action && <div>{action}</div>}
    </div>
  );
}
