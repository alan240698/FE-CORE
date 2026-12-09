"use client";

import { useSyncExternalStore } from "react";
import { NOW_TICK_INTERVAL_MS } from "./constants";

// One timer per page, started by the first subscriber, stopped by the last.
const listeners = new Set<() => void>();
let now = Date.now();
let timer: ReturnType<typeof setInterval> | null = null;

function tick() {
  now = Date.now();
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);

  if (timer === null) {
    // Refresh on (re)start so a value gone stale while unsubscribed is replaced.
    now = Date.now();
    timer = setInterval(tick, NOW_TICK_INTERVAL_MS);
  }

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const getSnapshot = () => now;

// No "now" on the server, so server HTML and hydration match.
const getServerSnapshot = () => null;

/**
 * Current epoch ms, refreshed every NOW_TICK_INTERVAL_MS; `null` during SSR and
 * hydration (render something time-independent then).
 */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
