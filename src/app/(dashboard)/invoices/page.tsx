'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { usePagination } from '@/hooks/use-pagination';
import { Eye } from 'lucide-react';
import { format } from 'date-fns';
import Link from 'next/link';

export default function InvoicesPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'ISSUED' | 'PAID' | 'CANCELLED'>('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', page, pageSize, statusFilter],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      return fetchApi<any>(`/invoices?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    {
      header: 'Invoice No',
      accessorKey: 'invoiceNo',
      cell: (item) => <span className="font-medium font-mono">{item.invoiceNo}</span>,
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
      header: 'Total Amount',
      accessorKey: 'totalAmount',
      cell: (item) => <span className="font-medium">${Number(item.totalAmount).toFixed(2)}</span>,
    },
    {
      header: 'Status',
      accessorKey: 'status',
      cell: (item) => <StatusBadge status={item.status} />,
    },
    {
      header: 'Due Date',
      accessorKey: 'dueDate',
      cell: (item) => (
        <span className={new Date(item.dueDate) < new Date() && item.status !== 'PAID' && item.status !== 'CANCELLED' ? 'text-red-500 font-medium' : ''}>
          {format(new Date(item.dueDate), 'MMM dd, yyyy')}
        </span>
      ),
    },
    {
      header: 'Actions',
      cell: (item) => (
        <Button variant="ghost" size="icon">
          <Link href={`/invoices/${item.id}`}>
            <Eye className="w-4 h-4 text-muted-foreground" />
          </Link>
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Manage customer invoices and track payments."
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
            {['ALL', 'DRAFT', 'ISSUED', 'PAID', 'CANCELLED'].map((status) => (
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
