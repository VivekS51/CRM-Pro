'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchApi, buildQueryString } from '@/lib/api-client';
import { PageHeader } from '@/components/ui/page-header';
import { DataTable, Column } from '@/components/ui/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { usePagination } from '@/hooks/use-pagination';
import { format } from 'date-fns';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useSearchParams } from 'next/navigation';

export default function StockMovementsPage() {
  const { page, pageSize, setPage, setPageSize } = usePagination();
  const searchParams = useSearchParams();
  const productId = searchParams.get('productId');

  const { data, isLoading } = useQuery({
    queryKey: ['stock-movements', page, pageSize, productId],
    queryFn: () => {
      const qs = buildQueryString({
        page,
        pageSize,
        productId,
      });
      return fetchApi<any>(`/inventory/movements?${qs}`);
    },
  });

  const columns: Column<any>[] = [
    {
      header: 'Date',
      accessorKey: 'createdAt',
      cell: (item) => format(new Date(item.createdAt), 'MMM dd, yyyy HH:mm'),
    },
    {
      header: 'Product',
      accessorKey: 'product',
      cell: (item) => (
        <div>
          <p className="font-medium">{item.product?.name}</p>
          <p className="text-xs text-muted-foreground">{item.product?.sku}</p>
        </div>
      ),
    },
    {
      header: 'Type',
      accessorKey: 'type',
      cell: (item) => <StatusBadge status={item.type} />,
    },
    {
      header: 'Quantity',
      accessorKey: 'quantity',
      cell: (item) => {
        const isPositive = ['IN', 'RETURN'].includes(item.type) || (item.type === 'ADJUSTMENT' && Number(item.quantity) > 0);
        return (
          <span className={`flex items-center gap-1 font-medium ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
            {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
            {Math.abs(Number(item.quantity))} {item.product?.unit}
          </span>
        );
      },
    },
    {
      header: 'Reference',
      accessorKey: 'referenceType',
      cell: (item) => (
        <div>
          <p className="text-sm">{item.referenceType || 'Manual'}</p>
          {item.referenceId && <p className="text-xs text-muted-foreground font-mono">{item.referenceId.slice(0, 8)}</p>}
        </div>
      ),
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
  ];

  return (
    <div>
      <PageHeader
        title="Stock Movements History"
        description="Detailed log of all inventory changes."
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
