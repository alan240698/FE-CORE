"use client";

import { useCallback, useEffect, useRef } from "react";

export interface UsePrefetchOptions {
  /** Called once real intent is detected - what to warm is entirely the caller's own
   * choice (an RTK Query `usePrefetch()` trigger, a `next/dynamic` import, a route
   * prefetch). This hook never calls an API itself - see
   * `.claude/rules/components-and-hooks.md` Hooks #5 - it only detects intent and
   * invokes whatever callback the caller already has. */
  onIntent: () => void;
  /** Minimum hover/focus dwell time before firing, filtering out an accidental
   * mouse pass-over - the same "really about to interact" threshold `next/link`'s own
   * hover-prefetch uses. */
  delayMs?: number;
}

export interface UsePrefetchHandlers {
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onFocus: () => void;
  onBlur: () => void;
}

/**
 * Detects "the user is probably about to use this" (a hover or keyboard focus that
 * lasts past `delayMs`) and calls `onIntent` - spread the returned handlers onto
 * whatever element should trigger it (`<Link {...usePrefetch({ onIntent })}>`).
 * Fires at most once per mounted instance - a 2nd hover/focus after the first firing
 * is a no-op, the same "warm it once, not on every pass" semantics as a real prefetch.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: a nav link/button whose target
 * page does real data fetching on mount gets a hover-prefetch to shave off that
 * request's latency.
 */
export function usePrefetch({ onIntent, delayMs = 150 }: UsePrefetchOptions): UsePrefetchHandlers {
  const firedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const start = useCallback(() => {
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
