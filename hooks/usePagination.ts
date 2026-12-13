"use client";

import { useState, useEffect } from "react";

export interface PaginationState {
  page:       number;
  pageSize:   number;
  totalItems: number;
  totalPages: number;
  from:       number; // 1-based index of first item on page
  to:         number; // 1-based index of last item on page
  setPage:    (p: number) => void;
  setPageSize:(n: number) => void;
  slice:      <T>(items: T[]) => T[];
  reset:      () => void;
}

export function usePagination(totalItems: number, defaultPageSize = 20): PaginationState {
  const [page,     setPageRaw]     = useState(1);
  const [pageSize, setPageSizeRaw] = useState(defaultPageSize);

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  // Clamp page when total shrinks (e.g. after filtering)
  useEffect(() => {
    if (page > totalPages) setPageRaw(totalPages);
  }, [page, totalPages]);

  function setPage(p: number) {
    setPageRaw(Math.max(1, Math.min(p, totalPages)));
  }

  function setPageSize(n: number) {
    setPageSizeRaw(n);
    setPageRaw(1); // reset to page 1 when page-size changes
  }

  function reset() {
    setPageRaw(1);
  }

  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, totalItems);

  function slice<T>(items: T[]): T[] {
    return items.slice((page - 1) * pageSize, page * pageSize);
  }

  return { page, pageSize, totalItems, totalPages, from, to, setPage, setPageSize, slice, reset };
}
