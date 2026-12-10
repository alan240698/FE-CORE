"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

const DEFAULT_EVENTS: (keyof WindowEventMap)[] = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
];

const TICK_MS = 1000;
const MS_PER_MINUTE = 60_000;

export interface UseSessionMonitorOptions {
  /** Minutes of inactivity before `onIdle` fires. */
  idleMinutes: number;
  /** Minutes before the idle cutoff to fire `onWarning`. `0` (default) disables it. */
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
  /** Marks activity now, for actions the DOM events miss (e.g. a WebSocket message). */
  reset: () => void;
}

/**
 * Client-side idle timer for UX (warn, redirect to login). Not a security control: a
 * client timer is trivially bypassed, so the server must still expire sessions itself.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useSessionMonitor({
  idleMinutes,
  warningMinutes = 0,
  onIdle,
  onWarning,
  onActive,
  events = DEFAULT_EVENTS,
}: UseSessionMonitorOptions): UseSessionMonitorResult {
  const idleMs = idleMinutes * MS_PER_MINUTE;
  const warningMs = warningMinutes * MS_PER_MINUTE;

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

  // Effect events: inline callbacks would otherwise restart the interval on every render,
  // and a parent re-rendering faster than TICK_MS would keep it from ever ticking.
  const fireIdle = useEffectEvent(() => onIdle());
  const fireActive = useEffectEvent(() => onActive?.());
  const fireWarning = useEffectEvent(() => onWarning?.());

  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const nextIdle = elapsed >= idleMs;
      const nextWarning = !nextIdle && warningMs > 0 && elapsed >= idleMs - warningMs;

      if (nextIdle !== isIdleRef.current) {
        isIdleRef.current = nextIdle;
        setIsIdle(nextIdle);
        if (nextIdle) fireIdle();
        else fireActive();
      }

      if (nextWarning !== isWarningRef.current) {
        isWarningRef.current = nextWarning;
        setIsWarning(nextWarning);
        if (nextWarning) fireWarning();
      }
    }, TICK_MS);

    return () => clearInterval(timer);
  }, [idleMs, warningMs]);

  return { isIdle, isWarning, reset };
}
