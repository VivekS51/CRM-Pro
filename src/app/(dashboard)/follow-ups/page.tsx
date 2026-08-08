'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { usePagination } from '@/hooks/use-pagination';
import { Plus, CheckCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import Link from 'next/link';

export default function FollowUpsPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const [filter, setFilter] = useState<'upcoming' | 'overdue' | 'today' | ''>('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['followups', page, pageSize, filter],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        filter,
      });
      return fetchApi<any>(`/followups?${qs}`);
    },
  });

  const markComplete = async (id: string) => {
    try {
      await fetchApi(`/followups/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'COMPLETED' }),
      });
      toast.success('Follow-up marked as completed');
      refetch();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update follow-up');
    }
  };

  const columns: Column<any>[] = [
    {
      header: 'Customer',
      accessorKey: 'customerId',
      cell: (item) => <span className="font-medium">{item.customer?.companyName}</span>,
    },
    {
      header: 'Type',
      accessorKey: 'type',
      cell: (item) => <span className="capitalize">{item.type.toLowerCase()}</span>,
    },
    {
      header: 'Scheduled Date',
      accessorKey: 'scheduledAt',
      cell: (item) => (
        <span className="flex items-center gap-1.5 text-sm">
          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
          {format(new Date(item.scheduledAt), 'MMM dd, yyyy HH:mm')}
        </span>
      ),
    },
    {
      header: 'Priority',
      accessorKey: 'priority',
      cell: (item) => <StatusBadge status={item.priority} />,
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (item) => <StatusBadge status={item.status} />,
    },
    {
      header: 'Notes',
      accessorKey: 'notes',
      cell: (item) => (
        <span className="truncate block max-w-[200px]" title={item.notes}>
          {item.notes || '-'}
        </span>
      ),
    },
    {
      header: 'Actions',
      cell: (item) => (
        <div className="flex items-center gap-2">
          {item.status === 'PENDING' && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markComplete(item.id)}
              className="h-8 text-green-500 hover:text-green-600 border-green-200 hover:bg-green-50 dark:border-green-900/50 dark:hover:bg-green-900/20"
            >
              <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
              Complete
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Follow-ups"
        description="Track your customer follow-ups and meetings."
        actions={
          <Link href="/follow-ups/new">
            <Button style={{ backgroundColor: 'var(--accent-primary)' }}>
              <Plus className="w-4 h-4 mr-2" />
              New Follow-up
            </Button>
          </Link>
        }
      />

      <DataTable
        data={data?.items || []}
        totalItems={data?.meta?.total || 0}
        columns={columns}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        isLoading={isLoading}
        filters={
          <div className="flex items-center gap-2">
            <Button
              variant={filter === '' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('')}
            >
              All
            </Button>
            <Button
              variant={filter === 'today' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('today')}
              className={filter === 'today' ? 'bg-indigo-600 text-white hover:bg-indigo-700' : ''}
            >
              Today
            </Button>
            <Button
              variant={filter === 'upcoming' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('upcoming')}
              className={filter === 'upcoming' ? 'bg-blue-600 text-white hover:bg-blue-700' : ''}
            >
              Upcoming
            </Button>
            <Button
              variant={filter === 'overdue' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('overdue')}
              className={filter === 'overdue' ? 'bg-red-600 text-white hover:bg-red-700' : ''}
            >
              Overdue
            </Button>
          </div>
        }
      />
    </div>
  );
}
