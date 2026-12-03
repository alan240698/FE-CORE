"use client";

import { useCallback, useSyncExternalStore } from "react";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). First real
// consumers: ShellSidebar's per-group pinned-open state and AppSidebar's
// collapsed/expanded state - both a per-viewer convenience, not data that must be
// shared or read back by the server, so plain localStorage is the right layer (see
// .claude/rules/components-and-hooks.md Hooks #3 for the typeof window guard below).

const CHANGE_EVENT = "stored-flag-change";

// `read` is `useSyncExternalStore`'s `getSnapshot` below - React calls it on EVERY
// render of every component subscribed to any key (not only when a value actually
// changed), so a real consumer with N keys open at once (e.g. ShellSidebar's N
// collapsible groups) did N synchronous `localStorage` reads on every single render of
// that sidebar. This module-level cache makes an unchanged key free after its first
// read; `invalidate` (called from `set` below and from a cross-tab "storage" event)
// is the only way an entry goes stale, so a cached value is always this tab's last
// known write, or this tab's last real `localStorage` read of another tab's write.
const cache = new Map<string, boolean>();

function read(key: string): boolean {
  const cached = cache.get(key);
  if (cached !== undefined) return cached;

  let value: boolean;
  try {
    value = localStorage.getItem(key) === "1";
  } catch {
    // Storage blocked (private browsing, quota, disabled by policy) is an expected,
    // non-exceptional condition here, not a bug - silent per general.md #9.
    value = false;
  }
  cache.set(key, value);
  return value;
}

/** `key` undefined clears every key - `storage` fires that way for `localStorage.clear()`. */
function invalidate(key?: string) {
  if (key) cache.delete(key);
  else cache.clear();
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    invalidate(event.key ?? undefined);
    listener();
  };
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * A boolean kept in localStorage (e.g. "sidebar collapsed", "this group pinned
 * open"). The server render and the first client render are `false`; a blocked
 * storage (private browsing) just behaves as always-`false`.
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
        if (next) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
        cache.set(key, next);
      } catch {
        // Storage blocked: the write above never happened, so the cache must not claim
        // it did either - drop the entry rather than caching a value that was never
        // really persisted (the flag then lasts until reload only, through the event
        // below, same as before this cache existed).
        invalidate(key);
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [key],
  );

  return [value, set];
}
