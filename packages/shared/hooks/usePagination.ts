"use client";

import { useState } from "react";

export interface UsePaginationOptions {
  /** Total number of items across every page - the caller's own filtered/sorted array length. */
  totalItems: number;
  initialPage?: number;
  initialPageSize?: number;
}

export interface UsePaginationResult {
  page: number;
  pageSize: number;
  totalPages: number;
  /** Inclusive start index into the caller's own array for the current page. */
  startIndex: number;
  /** Exclusive end index - `items.slice(startIndex, endIndex)` is the current page's items. */
  endIndex: number;
  canGoNext: boolean;
  canGoPrevious: boolean;
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  /** Resets to page 1, same convention as every real table/list UI (a new page size changes what "page 1" even means). */
  setPageSize: (size: number) => void;
}

/**
 * Page-number bookkeeping for an already-loaded array (or a paginated API's own
 * `total` count) - never fetches anything itself, only derives `startIndex`/`endIndex`
 * for the caller to slice. Deliberately does NOT clamp `page` with a `useEffect` -
 * `page` is derived at render time from the raw requested page + the current
 * `totalItems`/`pageSize`, so shrinking the underlying list (a filter narrowing it,
 * fewer search results) can never leave this hook pointing past the last real page,
 * with no extra render needed to correct it (same reasoning as
 * `.claude/rules/general.md`'s rerender-derived-state-no-effect guidance).
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. Built
 * ahead of a concrete UI need as part of a deliberate pass to catch up on common,
 * cross-cutting FE hooks (pagination/sort/filter/cache/upload/...), researched against
 * both the real backend contract and established library patterns - see
 * packages/shared/README.md's hooks section for the full list and rationale. TRIGGER to
 * wire up a real consumer: any list view adds pagination (`TicketList` today renders
 * every ticket, no paging). If no such need appears within a reasonable time, consider
 * removing this file rather than letting it sit unconsumed indefinitely - see
 * audit-architecture-security-review-2026-11-27.md, finding A7, and
 * `.claude/rules/components-and-hooks.md` Hooks #1.
 */
export function usePagination({
  totalItems,
  initialPage = 1,
  initialPageSize = 20,
}: UsePaginationOptions): UsePaginationResult {
  const [rawPage, setRawPage] = useState(initialPage);
  const [pageSize, setRawPageSize] = useState(initialPageSize);

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(Math.max(rawPage, 1), totalPages);

  const startIndex = (page - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);

  const canGoNext = page < totalPages;
  const canGoPrevious = page > 1;

  return {
    page,
    pageSize,
    totalPages,
    startIndex,
    endIndex,
    canGoNext,
    canGoPrevious,
    goToPage: setRawPage,
    // Step from the already-clamped `page`, not the raw request - repeatedly calling
    // nextPage() past the last page would otherwise let the raw value drift arbitrarily
    // far ahead of what's actually shown, only to jump unexpectedly if totalItems later
    // grows and raises totalPages.
    nextPage: () => setRawPage(page + 1),
    previousPage: () => setRawPage(page - 1),
    setPageSize: (size: number) => {
      setRawPageSize(size);
      setRawPage(1);
    },
  };
}
