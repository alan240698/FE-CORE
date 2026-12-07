"use client";

import { useState } from "react";

export type SortDirection = "asc" | "desc";

export interface UseSortOptions<T, K extends string> {
  /** One comparator per sortable key - the hook cannot know field types, so it never
   * guesses how to compare them; `a, b` order already encodes "asc", the hook flips it
   * itself for "desc". */
  comparators: Record<K, (a: T, b: T) => number>;
  initialKey?: K;
  initialDirection?: SortDirection;
}

export interface UseSortResult<T, K extends string> {
  sortKey: K | undefined;
  direction: SortDirection;
  /** Same key again flips direction; a different key starts at `asc`. */
  toggleSort: (key: K) => void;
  setSort: (key: K | undefined, direction?: SortDirection) => void;
  /** Returns a NEW sorted array (`toSorted`, never mutates `items`) when a key is
   * chosen; returns `items` itself, same reference, when no key is chosen - an
   * unsorted list costs nothing and stays reference-stable for the caller. */
  sort: (items: T[]) => T[];
}

/**
 * Sort-key/direction bookkeeping for an already-loaded array - the caller supplies one
 * comparator per sortable column (same shape as `Array.prototype.sort`'s own
 * comparator), this hook only owns which column and which direction are active, and
 * toggling between them.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: any list view gets a sortable
 * column header (`TicketList` today renders tickets in server/store order only).
 */
export function useSort<T, K extends string>({
  comparators,
  initialKey,
  initialDirection = "asc",
}: UseSortOptions<T, K>): UseSortResult<T, K> {
  const [sortKey, setSortKey] = useState<K | undefined>(initialKey);
  const [direction, setDirection] = useState<SortDirection>(initialDirection);

  const setSort = (key: K | undefined, nextDirection: SortDirection = "asc") => {
    setSortKey(key);
    setDirection(nextDirection);
  };

  const toggleSort = (key: K) => {
    if (key !== sortKey) {
      setSort(key, "asc");
      return;
    }

    setDirection((current) => (current === "asc" ? "desc" : "asc"));
  };

  const sort = (items: T[]): T[] => {
    if (!sortKey) return items;

    const comparator = comparators[sortKey];
    const sign = direction === "asc" ? 1 : -1;

    return items.toSorted((a, b) => sign * comparator(a, b));
  };

  return { sortKey, direction, toggleSort, setSort, sort };
}
