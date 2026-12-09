"use client";

import { useCallback, useSyncExternalStore } from "react";

// Per-viewer UI flags the server never reads, so plain localStorage is enough. Never
// store anything sensitive here: values are only "1" or absent.

const STORED_TRUE = "1";

// Perf: `read` is `getSnapshot`, called on every render of every subscriber, so cache it
// to avoid N `localStorage` reads per render. Only `invalidate` (from the cross-tab
// "storage" event) clears an entry.
const cache = new Map<string, boolean>();

// One window "storage" listener shared by every mounted hook, not one per instance.
const listeners = new Set<() => void>();

function read(key: string): boolean {
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  let value: boolean;
  try {
    // Anything but the exact marker (another app's value, a hand edit) reads as false.
    value = localStorage.getItem(key) === STORED_TRUE;
  } catch {
    // Blocked storage (private browsing, quota, policy) is expected: fail silently.
    value = false;
  }
  cache.set(key, value);
  return value;
}

/** `key` null clears every key - `storage` fires that way for `localStorage.clear()`. */
function invalidate(key: string | null) {
  if (key === null) cache.clear();
  else cache.delete(key);
}

function notify() {
  listeners.forEach((listener) => listener());
}

function onStorage(event: StorageEvent) {
  invalidate(event.key);
  notify();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

/**
 * A boolean kept in localStorage (e.g. "sidebar collapsed", "this group pinned
 * open"). The server render and hydration use `false`. If storage is blocked or full,
 * the flag still toggles but only lasts until reload.
 */
export function useStoredFlag(key: string): [boolean, (next: boolean) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => false,
  );

  const set = useCallback(
    (next: boolean) => {
      try {
        if (next) localStorage.setItem(key, STORED_TRUE);
        else localStorage.removeItem(key);
      } catch {
        // Blocked or full storage is expected: keep the value in memory only (below).
      }
      cache.set(key, next);
      notify();
    },
    [key],
  );

  return [value, set];
}
