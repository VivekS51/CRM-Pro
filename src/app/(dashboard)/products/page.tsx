'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { usePagination } from '@/hooks/use-pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { Plus, Eye, AlertTriangle, Pencil } from 'lucide-react';
import Link from 'next/link';

export default function ProductsPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['products', page, pageSize, debouncedSearch, lowStockOnly],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        search: debouncedSearch,
        lowStock: lowStockOnly ? true : undefined,
      });
      return fetchApi<any>(`/products?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
      cell: (item) => <span className="font-medium">{item.name}</span>,
    },
    { header: 'SKU', accessorKey: 'sku' },
    { header: 'Category', accessorKey: 'category' },
    {
      header: 'Price',
      accessorKey: 'price',
      cell: (item) => `$${Number(item.price).toFixed(2)}`,
    },
    {
      header: 'Stock',
      accessorKey: 'currentStock',
      cell: (item) => (
        <span className="flex items-center gap-2">
          {item.currentStock} {item.unit}
          {item.currentStock <= item.minStockLevel && (
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          )}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'isActive',
      cell: (item) => (
        <span className={item.isActive ? 'text-green-500' : 'text-slate-500'}>
          {item.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      header: 'Actions',
      cell: (item) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon">
            <Link href={`/products/${item.id}`}>
              <Eye className="w-4 h-4 text-muted-foreground" />
            </Link>
          </Button>
          <Link href={`/products/${item.id}/edit`}>
            <Button variant="ghost" size="icon">
              <Pencil className="w-4 h-4 text-emerald-400" />
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        description="Manage your product catalog and inventory base."
        actions={
          <Link href="/products/new">
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <Plus className="w-4 h-4 mr-2" />
              Add Product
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
        searchPlaceholder="Search products by name or SKU..."
        isLoading={isLoading}
        filters={
          <Button
            variant={lowStockOnly ? 'default' : 'outline'}
            size="sm"
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={lowStockOnly ? 'bg-amber-600 text-white hover:bg-amber-700' : ''}
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Low Stock Alerts
          </Button>
        }
      />
    </div>
  );
}
