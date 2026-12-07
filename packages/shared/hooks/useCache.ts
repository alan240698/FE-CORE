"use client";

import { useCallback, useSyncExternalStore } from "react";

interface CacheEntry {
  value: unknown;
  /** `null` = never expires. */
  expiresAt: number | null;
}

// Module-level (same pattern as useStoredFlag.ts) - every `useCache(key)` instance
// sharing the same `key` reads/writes the SAME entry, so two components caching (or
// reading) the same computed value stay in sync without prop drilling or context.
// This is a generic key/value store - it never calls an API itself (no `fetch` inside
// this file) - the caller decides what goes in it, the same way `useStoredFlag` never
// assumes what a stored boolean means.
const store = new Map<string, CacheEntry>();
const listeners = new Set<() => void>();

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

function write<T>(key: string, value: T, ttlMs?: number) {
  store.set(key, { value, expiresAt: ttlMs ? Date.now() + ttlMs : null });
  notify();
}

function remove(key?: string) {
  if (key) store.delete(key);
  else store.clear();
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * A key/value cache shared across every component in the tab, with an optional
 * per-entry TTL - for memoizing an expensive computed value or de-duplicating a
 * lookup, never for calling an API itself (that's an RTK Query endpoint, see
 * `.claude/rules/components-and-hooks.md` Hooks #5 - this hook only STORES whatever
 * value the caller already has, including one an RTK Query hook produced).
 *
 * Deliberately in-memory only (no `localStorage`, unlike `useStoredFlag`/
 * `useWorkspaceTabs`) - a cache is expected to not survive a reload by definition (the
 * whole point of a TTL is "safe to recompute"), persisting it would only risk serving
 * a stale value past its own expiry after a reload with no in-memory clock running to
 * invalidate it.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: an expensive derived value (a
 * client-side computation, not a 2nd copy of server data RTK Query already caches)
 * gets recomputed more often than its real staleness tolerance allows.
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

/** Clears every entry in the shared cache - e.g. on logout, so a cached value never
 * leaks across 2 different users' sessions in the same tab. */
export function clearCache() {
  remove();
}
