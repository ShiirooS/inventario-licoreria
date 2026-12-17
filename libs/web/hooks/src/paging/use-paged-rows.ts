import { useState } from 'react';
import { PAGE_SIZE } from '@licoreria/core/constants/paging';

/** Splits rows already loaded into pages. The page is clamped when the list gets shorter. */
export const usePagedRows = <Row>(rows: readonly Row[]) => {
  const [requested, setRequested] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(requested, pageCount);
  return {
    rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    page,
    pageCount,
    previous: () => setRequested(Math.max(1, page - 1)),
    next: () => setRequested(Math.min(pageCount, page + 1)),
  };
};
