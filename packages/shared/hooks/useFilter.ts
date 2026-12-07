"use client";

import { useState } from "react";

export interface UseFilterOptions<T, F extends Record<string, unknown>> {
  initialFilters: F;
  /**
   * One predicate per filter key, deciding whether `item` passes for the CURRENT value
   * of that filter. A "no filter applied" value (e.g. `statusFilter === "all"`, an
   * empty search string) is the predicate's own job to recognize and return `true`
   * for - this hook has no way to guess what "off" means for an arbitrary filter, the
   * same reasoning `TicketList.tsx`'s own hand-written status filter already follows
   * (`statusFilter === "all" || ticket.status === statusFilter`).
   */
  predicates: { [K in keyof F]: (item: T, value: F[K]) => boolean };
}

export interface UseFilterResult<T, F> {
  filters: F;
  setFilter: <K extends keyof F>(key: K, value: F[K]) => void;
  resetFilters: () => void;
  /** An item must pass EVERY filter's predicate (AND, not OR) to be kept. */
  filter: (items: T[]) => T[];
}

/**
 * Named-filter bookkeeping for an already-loaded array - each filter is independent
 * (its own current value + its own predicate), combined with AND. The caller owns
 * what each filter actually checks; this hook only owns the current filter VALUES and
 * applying them together.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: a 2nd independent filter appears
 * on some list (today `TicketList`'s one `statusFilter` is plain `useState` in
 * `ticketSlice.ts`, which is still the right call for exactly one filter - this hook
 * earns its keep once there are ≥2 filters to combine).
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

  const filter = (items: T[]): T[] =>
    items.filter((item) =>
      (Object.keys(predicates) as (keyof F)[]).every((key) => predicates[key](item, filters[key])),
    );

  return { filters, setFilter, resetFilters, filter };
}
