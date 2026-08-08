import { useState, useCallback } from 'react';
import { DEFAULT_PAGE_SIZE } from '@/lib/constants';

interface PaginationState {
  page: number;
  pageSize: number;
}

export function usePagination(initialPageSize = DEFAULT_PAGE_SIZE) {
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    pageSize: initialPageSize,
  });

  const setPage = useCallback((page: number) => {
    setPagination((prev) => ({ ...prev, page }));
  }, []);

  const setPageSize = useCallback((pageSize: number) => {
    setPagination({ page: 1, pageSize });
  }, []);

  const reset = useCallback(() => {
    setPagination({ page: 1, pageSize: initialPageSize });
  }, [initialPageSize]);

  return {
    ...pagination,
    setPage,
    setPageSize,
    reset,
  };
}
