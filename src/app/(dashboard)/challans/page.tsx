'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { usePagination } from '@/hooks/use-pagination';
import { Plus, Eye } from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';

export default function ChallansPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED'>('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['challans', page, pageSize, statusFilter],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      return fetchApi<any>(`/challans?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    {
      header: 'Challan No',
      accessorKey: 'challanNo',
      cell: (item) => <span className="font-medium font-mono">{item.challanNo}</span>,
    },
    {
      header: 'Date',
      accessorKey: 'issueDate',
      cell: (item) => format(new Date(item.issueDate), 'MMM dd, yyyy'),
    },
    {
      header: 'Customer',
      accessorKey: 'customer',
      cell: (item) => <span className="font-medium">{item.customer?.companyName}</span>,
    },
    {
      header: 'Items',
      accessorKey: 'items',
      cell: (item) => `${item.items?.length || 0} items`,
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (item) => <StatusBadge status={item.status} />,
    },
    {
      header: 'Actions',
      cell: (item) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon">
            <Link href={`/challans/${item.id}`}>
              <Eye className="w-4 h-4 text-muted-foreground" />
            </Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Delivery Challans"
        description="Manage delivery challans and dispatch orders."
        actions={
          <Link href="/challans/new">
            <Button style={{ backgroundColor: 'var(--accent-primary)' }}>
              <Plus className="w-4 h-4 mr-2" />
              Create Challan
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
          <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
            {['ALL', 'DRAFT', 'CONFIRMED', 'DELIVERED', 'CANCELLED'].map((status) => (
              <Button
                key={status}
                variant={statusFilter === status ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter(status as any)}
              >
                {status.charAt(0) + status.slice(1).toLowerCase()}
              </Button>
            ))}
          </div>
        }
      />
    </div>
  );
}
