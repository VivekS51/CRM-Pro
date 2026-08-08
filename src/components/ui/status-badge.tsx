import { cn } from '@/lib/utils';
import { STATUS_COLORS } from '@/lib/constants';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  // Try to find the color class in STATUS_COLORS
  // @ts-ignore - dynamic key
  const colorClass = STATUS_COLORS[status] || 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';
  
  // Format the text: replace underscores with spaces, Title Case
  const formattedStatus = status
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        colorClass,
        className
      )}
    >
      {formattedStatus}
    </span>
  );
}
