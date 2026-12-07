"use client";

import { useSyncExternalStore } from "react";
import { NOW_TICK_INTERVAL_MS } from "./constants";

// ONE timer for the whole page, however many relative times are on screen (Discourse's
// pattern) - started by the first subscriber, stopped when the last one leaves.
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
    // Fresh value on (re)start: React re-reads the snapshot right after subscribing,
    // so a value gone stale while nothing was listening is replaced at once.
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

// The server has no "now" the browser would agree with - render without one, so the
// server HTML and the browser's first render match (no hydration mismatch).
const getServerSnapshot = () => null;

/**
 * The current time in epoch ms, refreshed every NOW_TICK_INTERVAL_MS - or `null` during
 * server rendering and hydration. Callers render something time-independent for
 * `null` (e.g. the absolute date) and the relative wording once it's a number.
 */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
