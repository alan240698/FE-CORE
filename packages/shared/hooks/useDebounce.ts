"use client";

import { useEffect, useState } from "react";

/**
 * Returns `value` only after it has stopped changing for `delayMs` (e.g. a search input).
 * SSR-safe.
 *
 * `"use client"` is required: Next.js rejects hooks reachable from the `index.ts` barrel
 * in Server Components, even if none calls this hook.
 */
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
