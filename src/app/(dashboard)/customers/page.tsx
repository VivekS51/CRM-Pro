'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { usePagination } from '@/hooks/use-pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { Plus, Eye } from 'lucide-react';
import Link from 'next/link';

export default function CustomersPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);

  const { data, isLoading } = useQuery({
    queryKey: ['customers', page, pageSize, debouncedSearch],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        search: debouncedSearch,
      });
      return fetchApi<any>(`/customers?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    { header: 'ID', accessorKey: 'id' },
    {
      header: 'Company Name',
      accessorKey: 'companyName',
      cell: (item) => <span className="font-medium">{item.companyName}</span>,
    },
    { header: 'Contact Person', accessorKey: 'contactPerson' },
    { header: 'Email', accessorKey: 'email' },
    { header: 'Phone', accessorKey: 'phone' },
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
            <Link href={`/customers/${item.id}`}>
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
        title="Customers"
        description="Manage your customer relationships and contacts."
        actions={
          <Link href="/customers/new">
            <Button style={{ backgroundColor: 'var(--accent-primary)' }}>
              <Plus className="w-4 h-4 mr-2" />
              Add Customer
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
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search customers..."
        isLoading={isLoading}
      />
    </div>
  );
}
