"use client";

import { useState } from "react";

export interface UseFilterOptions<T, F extends Record<string, unknown>> {
  initialFilters: F;
  /**
   * One predicate per filter key. The predicate must return `true` for its own "off"
   * value (e.g. `"all"`, empty search); the hook can't guess it.
   */
  predicates: { [K in keyof F]: (item: T, value: F[K]) => boolean };
}

export interface UseFilterResult<T, F> {
  filters: F;
  setFilter: <K extends keyof F>(key: K, value: F[K]) => void;
  resetFilters: () => void;
  /** Items passing every predicate (AND). */
  filter: (items: T[]) => T[];
}

/**
 * Named filters over a loaded array, combined with AND. The caller owns the predicates;
 * the hook owns the current values. For one filter, plain `useState` is enough.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useFilter<T, F extends Record<string, unknown>>({
  initialFilters,
  predicates,
}: UseFilterOptions<T, F>): UseFilterResult<T, F> {
  const [filters, setFilters] = useState<F>(initialFilters);

  const setFilter = <K extends keyof F>(key: K, value: F[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const resetFilters = () => setFilters(initialFilters);

  const filter = (items: T[]): T[] => {
    // `Object.keys` returns `string[]`; these are exactly the keys of `predicates`.
    const keys = Object.keys(predicates) as (keyof F)[];
    return items.filter((item) => keys.every((key) => predicates[key](item, filters[key])));
  };

  return { filters, setFilter, resetFilters, filter };
}
