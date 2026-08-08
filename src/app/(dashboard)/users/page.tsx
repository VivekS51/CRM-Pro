'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { usePagination } from '@/hooks/use-pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { format } from 'date-fns';

export default function UsersPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, pageSize, debouncedSearch],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        search: debouncedSearch,
      });
      return fetchApi<any>(`/users?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
      cell: (item) => <span className="font-medium">{item.name}</span>,
    },
    { header: 'Email', accessorKey: 'email' },
    {
      header: 'Role',
      accessorKey: 'role',
      cell: (item) => <StatusBadge status={item.role} />,
    },
    {
      header: 'Status',
      accessorKey: 'isActive',
      cell: (item) => (
        <span className={item.isActive ? 'text-green-500 font-medium' : 'text-slate-500 font-medium'}>
          {item.isActive ? 'Active' : 'Deactivated'}
        </span>
      ),
    },
    {
      header: 'Joined Date',
      accessorKey: 'createdAt',
      cell: (item) => format(new Date(item.createdAt), 'MMM dd, yyyy'),
    },
  ];

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage system access and team members."
      />

      <DataTable
        data={data?.items || []}
        totalItems={data?.meta?.total || 0}
        columns={columns}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search users..."
        isLoading={isLoading}
      />
    </div>
  );
}
