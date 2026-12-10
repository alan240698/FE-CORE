"use client";

import { useState } from "react";

const DEFAULT_PAGE_SIZE = 20;

/** Floors `value` to an integer >= `min`; NaN/Infinity become `fallback`. */
function toIntAtLeast(value: number, min: number, fallback: number): number {
  return Number.isFinite(value) ? Math.max(min, Math.floor(value)) : fallback;
}

export interface UsePaginationOptions {
  /** Total item count across all pages. */
  totalItems: number;
  initialPage?: number;
  initialPageSize?: number;
}

export interface UsePaginationResult {
  page: number;
  pageSize: number;
  totalPages: number;
  /** Inclusive start index of the current page. */
  startIndex: number;
  /** Exclusive end index: `items.slice(startIndex, endIndex)`. */
  endIndex: number;
  canGoNext: boolean;
  canGoPrevious: boolean;
  goToPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  /** Resets to page 1. A size below 1 or not finite falls back to the default. */
  setPageSize: (size: number) => void;
}

/**
 * Page bookkeeping: derives `startIndex`/`endIndex` for the caller to slice. `page` is
 * clamped at render time, not in an effect, so a shrinking list never points past the
 * last page and needs no extra render. Invalid numbers (NaN, negative, fractional) are
 * normalized, never propagated into the indices.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function usePagination({
  totalItems,
  initialPage = 1,
  initialPageSize = DEFAULT_PAGE_SIZE,
}: UsePaginationOptions): UsePaginationResult {
  const [rawPage, setRawPage] = useState(initialPage);
  const [rawPageSize, setRawPageSize] = useState(initialPageSize);

  const pageSize =
    rawPageSize >= 1 ? toIntAtLeast(rawPageSize, 1, DEFAULT_PAGE_SIZE) : DEFAULT_PAGE_SIZE;
  const itemCount = toIntAtLeast(totalItems, 0, 0);
  const totalPages = Math.max(1, Math.ceil(itemCount / pageSize));
  const clampPage = (value: number) => Math.min(toIntAtLeast(value, 1, 1), totalPages);
  const page = clampPage(rawPage);

  const startIndex = (page - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, itemCount);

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
    // Step from the clamped page and stay in range: a raw value past the end would jump
    // later when totalItems grows. Functional, so two calls in one batch step twice.
    nextPage: () => setRawPage((current) => clampPage(clampPage(current) + 1)),
    previousPage: () => setRawPage((current) => clampPage(clampPage(current) - 1)),
    setPageSize: (size: number) => {
      setRawPageSize(size);
      setRawPage(1);
    },
  };
}
