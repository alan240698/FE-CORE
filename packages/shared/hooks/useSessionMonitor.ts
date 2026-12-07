"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_EVENTS: (keyof WindowEventMap)[] = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
];

const TICK_MS = 1000;

export interface UseSessionMonitorOptions {
  /** Minutes of inactivity before `onIdle` fires. */
  idleMinutes: number;
  /** Minutes before the idle cutoff that `onWarning` fires (a "still there?" window).
   * `0` (default) disables the warning stage entirely. */
  warningMinutes?: number;
  onIdle: () => void;
  onWarning?: () => void;
  /** Fires once when activity resumes after having gone idle. */
  onActive?: () => void;
  /** DOM events counted as activity. Default covers mouse, keyboard, scroll and touch. */
  events?: (keyof WindowEventMap)[];
}

export interface UseSessionMonitorResult {
  isIdle: boolean;
  isWarning: boolean;
  /** Manually marks activity now - for an action the listened DOM events wouldn't
   * catch (a background save succeeding, a WebSocket message arriving). */
  reset: () => void;
}

/**
 * A purely client-side idle timer - there is no real backend idle-activity/auto-logout
 * mechanism to integrate with today (checked directly against the backend repo:
 * `config/session.php` only has a plain session LIFETIME, no activity tracking), so
 * this can only ever be a UX nicety (show a warning, redirect to login) layered on top
 * of whatever the server's own session timeout already enforces independently - the
 * server must still expire the session/token on its own schedule regardless of
 * whether this hook ever runs, since a client-side timer is trivially bypassable.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: a product decision to warn/log out
 * an idle user client-side (none made yet - today's session simply expires silently
 * server-side per `SESSION_LIFETIME`).
 */
export function useSessionMonitor({
  idleMinutes,
  warningMinutes = 0,
  onIdle,
  onWarning,
  onActive,
  events = DEFAULT_EVENTS,
}: UseSessionMonitorOptions): UseSessionMonitorResult {
  const idleMs = idleMinutes * 60_000;
  const warningMs = warningMinutes * 60_000;

  const lastActivityRef = useRef(Date.now());
  const isIdleRef = useRef(false);
  const isWarningRef = useRef(false);

  const [isIdle, setIsIdle] = useState(false);
  const [isWarning, setIsWarning] = useState(false);

  const reset = useCallback(() => {
    lastActivityRef.current = Date.now();
  }, []);

  useEffect(() => {
    const handleActivity = () => reset();

    events.forEach((event) => window.addEventListener(event, handleActivity, { passive: true }));
    return () => {
      events.forEach((event) => window.removeEventListener(event, handleActivity));
    };
  }, [events, reset]);

  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const nextIdle = elapsed >= idleMs;
      const nextWarning = !nextIdle && warningMs > 0 && elapsed >= idleMs - warningMs;

      if (nextIdle !== isIdleRef.current) {
        isIdleRef.current = nextIdle;
        setIsIdle(nextIdle);
        if (nextIdle) onIdle();
        else onActive?.();
      }

      if (nextWarning !== isWarningRef.current) {
        isWarningRef.current = nextWarning;
        setIsWarning(nextWarning);
        if (nextWarning) onWarning?.();
      }
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [idleMs, warningMs, onIdle, onWarning, onActive]);

  return { isIdle, isWarning, reset };
}
