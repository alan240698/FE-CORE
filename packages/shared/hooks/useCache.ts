"use client";

import { useCallback, useSyncExternalStore } from "react";

interface CacheEntry {
  value: unknown;
  /** `null` = never expires. */
  expiresAt: number | null;
}

// Module-level: every `useCache(key)` with the same key shares one entry. Never calls an
// API itself - the caller decides what goes in.
const store = new Map<string, CacheEntry>();
const listeners = new Set<() => void>();
const expiryTimers = new Map<string, ReturnType<typeof setTimeout>>();

/** Longest delay `setTimeout` supports (2^31 - 1 ms, ~24.8 days); a longer one fires at
 * once. Longer TTLs rely on the read-time check alone. */
const MAX_TIMER_DELAY_MS = 2_147_483_647;

function notify() {
  listeners.forEach((listener) => listener());
}

function isExpired(entry: CacheEntry): boolean {
  return entry.expiresAt !== null && entry.expiresAt <= Date.now();
}

function read<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;

  if (isExpired(entry)) {
    store.delete(key);
    return undefined;
  }

  return entry.value as T;
}

function cancelExpiry(key?: string) {
  if (key === undefined) {
    expiryTimers.forEach((timer) => clearTimeout(timer));
    expiryTimers.clear();
    return;
  }
  clearTimeout(expiryTimers.get(key));
  expiryTimers.delete(key);
}

function assertValidTtl(ttlMs: number | undefined) {
  if (ttlMs !== undefined && !(Number.isFinite(ttlMs) && ttlMs > 0)) {
    throw new RangeError(
      `useCache: ttlMs must be a positive number of milliseconds, got ${ttlMs}.`,
    );
  }
}

function write<T>(key: string, value: T, ttlMs?: number) {
  assertValidTtl(ttlMs);
  cancelExpiry(key);
  store.set(key, { value, expiresAt: ttlMs === undefined ? null : Date.now() + ttlMs });

  // Evict AT expiry so the screen updates by itself, not on some later re-render.
  if (ttlMs !== undefined && ttlMs <= MAX_TIMER_DELAY_MS) {
    expiryTimers.set(
      key,
      setTimeout(() => {
        expiryTimers.delete(key);
        store.delete(key);
        notify();
      }, ttlMs),
    );
  }
  notify();
}

function remove(key?: string) {
  cancelExpiry(key);
  if (key === undefined) store.clear();
  else store.delete(key);
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * A key/value cache shared across the tab, with an optional per-entry TTL - for an
 * expensive computed value, never for calling an API (that's RTK Query). In memory only:
 * a cache must not outlive a reload. `ttlMs` omitted = never expires; otherwise it must
 * be a positive number (throws `RangeError`). Call `clearCache()` on sign-out.
 */
export function useCache<T>(
  key: string,
): [T | undefined, (value: T, ttlMs?: number) => void, () => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => read<T>(key),
    () => undefined,
  );

  const set = useCallback((next: T, ttlMs?: number) => write(key, next, ttlMs), [key]);
  const clear = useCallback(() => remove(key), [key]);

  return [value, set, clear];
}

/** Clears every entry - call it on sign-out so a value never leaks to the next user. */
export function clearCache() {
  remove();
}
