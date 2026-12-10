"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Updates the returned value at most once per `intervalMs`, for continuously changing
 * values (scroll, progress). Unlike `useDebounce`, it updates during the changes.
 *
 * `"use client"`: required for the same reason as `useDebounce.ts`.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useThrottle<T>(value: T, intervalMs: number): T {
  const [throttled, setThrottled] = useState(value);
  const lastRanAt = useRef(Date.now());

  useEffect(() => {
    const elapsed = Date.now() - lastRanAt.current;
    const remaining = intervalMs - elapsed;

    if (remaining <= 0) {
      lastRanAt.current = Date.now();
      setThrottled(value);
      return;
    }

    const timer = setTimeout(() => {
      lastRanAt.current = Date.now();
      setThrottled(value);
    }, remaining);

    return () => clearTimeout(timer);
  }, [value, intervalMs]);

  return throttled;
}
