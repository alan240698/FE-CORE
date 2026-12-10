"use client";

import { useState } from "react";

export type SortDirection = "asc" | "desc";

export interface UseSortOptions<T, K extends string> {
  /** One ascending comparator per sortable key; the hook flips it for "desc". */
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
  /** A new sorted array (never mutates `items`); `items` itself, same reference, when
   * no key is chosen or it has no comparator. */
  sort: (items: T[]) => T[];
}

interface SortState<K extends string> {
  sortKey: K | undefined;
  direction: SortDirection;
}

/**
 * Sort key/direction state for a loaded array. The caller supplies the comparators;
 * the hook tracks and toggles the active key and direction.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useSort<T, K extends string>({
  comparators,
  initialKey,
  initialDirection = "asc",
}: UseSortOptions<T, K>): UseSortResult<T, K> {
  // One state object, so `toggleSort` can read the current key in a functional update.
  const [{ sortKey, direction }, setState] = useState<SortState<K>>({
    sortKey: initialKey,
    direction: initialDirection,
  });

  const setSort = (key: K | undefined, nextDirection: SortDirection = "asc") => {
    setState({ sortKey: key, direction: nextDirection });
  };

  const toggleSort = (key: K) => {
    setState((current) =>
      current.sortKey === key
        ? { sortKey: key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { sortKey: key, direction: "asc" },
    );
  };

  const sort = (items: T[]): T[] => {
    if (sortKey === undefined) return items;

    // Missing when `comparators` changed shape at runtime (e.g. a removed column).
    const comparator: ((a: T, b: T) => number) | undefined = comparators[sortKey];
    if (!comparator) return items;

    const sign = direction === "asc" ? 1 : -1;
    return items.toSorted((a, b) => sign * comparator(a, b));
  };

  return { sortKey, direction, toggleSort, setSort, sort };
}
