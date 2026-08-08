'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { usePagination } from '@/hooks/use-pagination';
import { format } from 'date-fns';

export default function AuditLogsPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, pageSize],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
      });
      return fetchApi<any>(`/audit-logs?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    {
      header: 'Timestamp',
      accessorKey: 'createdAt',
      cell: (item) => format(new Date(item.createdAt), 'MMM dd, yyyy HH:mm:ss'),
    },
    {
      header: 'User',
      accessorKey: 'user',
      cell: (item) => (
        <div>
          <p className="font-medium">{item.user?.name || 'System'}</p>
          <p className="text-xs text-muted-foreground">{item.user?.email || 'N/A'}</p>
        </div>
      ),
    },
    {
      header: 'Action',
      accessorKey: 'action',
      cell: (item) => <StatusBadge status={item.action} />,
    },
    {
      header: 'Entity Type',
      accessorKey: 'entityType',
      cell: (item) => <span className="font-mono text-xs p-1 bg-slate-800 rounded">{item.entityType}</span>,
    },
    {
      header: 'Entity ID',
      accessorKey: 'entityId',
      cell: (item) => <span className="font-mono text-xs">{item.entityId}</span>,
    },
    {
      header: 'IP Address',
      accessorKey: 'ipAddress',
    },
  ];

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description="System-wide activity monitoring and security logging."
      />

      <DataTable
        data={data?.items || []}
        totalItems={data?.meta?.total || 0}
        columns={columns}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        isLoading={isLoading}
      />
    </div>
  );
}
