'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { usePagination } from '@/hooks/use-pagination';
import { useDebounce } from '@/hooks/use-debounce';
import { Plus, History, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

export default function InventoryPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [stockStatus, setStockStatus] = useState<'all' | 'low' | 'out'>('all');

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', page, pageSize, debouncedSearch, stockStatus],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        search: debouncedSearch,
        stockStatus: stockStatus === 'all' ? undefined : stockStatus,
      });
      return fetchApi<any>(`/inventory?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    {
      header: 'Product',
      accessorKey: 'name',
      cell: (item) => (
        <div>
          <p className="font-medium">{item.name}</p>
          <p className="text-xs text-muted-foreground" style={{ color: 'var(--text-muted)' }}>{item.sku}</p>
        </div>
      ),
    },
    { header: 'Category', accessorKey: 'category' },
    {
      header: 'Current Stock',
      accessorKey: 'currentStock',
      cell: (item) => (
        <span className="font-medium text-lg">
          {item.currentStock} <span className="text-sm font-normal text-muted-foreground" style={{ color: 'var(--text-muted)' }}>{item.unit}</span>
        </span>
      ),
    },
    {
      header: 'Min Level',
      accessorKey: 'minStockLevel',
      cell: (item) => `${item.minStockLevel} ${item.unit}`,
    },
    {
      header: 'Status',
      cell: (item) => {
        if (item.currentStock <= 0) {
          return <span className="text-red-500 font-medium flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5"/> Out of Stock</span>;
        }
        if (item.currentStock <= item.minStockLevel) {
          return <span className="text-amber-500 font-medium flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5"/> Low Stock</span>;
        }
        return <span className="text-green-500 font-medium">In Stock</span>;
      },
    },
    {
      header: 'Actions',
      cell: (item) => (
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm">
            <Link href={`/inventory/movements?productId=${item.id}`}>
              <History className="w-4 h-4 mr-2" />
              History
            </Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Inventory Overview"
        description="Monitor product stock levels across your warehouse."
        actions={
          <div className="flex items-center gap-3">
            <Button variant="outline">
              <Link href="/inventory/movements">
                <History className="w-4 h-4 mr-2" />
                All Movements
              </Link>
            </Button>
            <Button style={{ backgroundColor: 'var(--accent-primary)' }}>
              <Link href="/inventory/adjust">
                <Plus className="w-4 h-4 mr-2" />
                Adjust Stock
              </Link>
            </Button>
          </div>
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
        searchPlaceholder="Search inventory by product..."
        isLoading={isLoading}
        filters={
          <div className="flex items-center gap-2">
            <Button
              variant={stockStatus === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStockStatus('all')}
            >
              All
            </Button>
            <Button
              variant={stockStatus === 'low' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStockStatus('low')}
              className={stockStatus === 'low' ? 'bg-amber-600 text-white hover:bg-amber-700' : ''}
            >
              Low Stock
            </Button>
            <Button
              variant={stockStatus === 'out' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStockStatus('out')}
              className={stockStatus === 'out' ? 'bg-red-600 text-white hover:bg-red-700' : ''}
            >
              Out of Stock
            </Button>
          </div>
        }
      />
    </div>
  );
}
