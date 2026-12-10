"use client";

import { useCallback, useEffect, useRef } from "react";

const DEFAULT_DELAY_MS = 150;

export interface UsePrefetchOptions {
  /** Called once intent is detected; the caller decides what to warm (RTK Query
   * prefetch, `next/dynamic` import, route prefetch). */
  onIntent: () => void;
  /** Hover/focus dwell time before firing, to ignore accidental pass-overs. */
  delayMs?: number;
}

export interface UsePrefetchHandlers {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
}

/**
 * Calls `onIntent` when hover or focus lasts past `delayMs`. Spread the handlers onto
 * the trigger (`<Link {...usePrefetch({ onIntent })}>`). Fires at most once per mount.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function usePrefetch({
  onIntent,
  delayMs = DEFAULT_DELAY_MS,
}: UsePrefetchOptions): UsePrefetchHandlers {
  const firedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const start = useCallback(() => {
    // Hover then focus would otherwise start a second timer, leaking the first past
    // `cancel` and firing `onIntent` twice.
    clearTimeout(timerRef.current);
    if (firedRef.current) return;

    timerRef.current = setTimeout(() => {
      firedRef.current = true;
      onIntent();
    }, delayMs);
  }, [onIntent, delayMs]);

  const cancel = useCallback(() => {
    clearTimeout(timerRef.current);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return {
    onMouseEnter: start,
    onMouseLeave: cancel,
    onFocus: start,
    onBlur: cancel,
  };
}
