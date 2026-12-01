"use client";

import { useCallback, useSyncExternalStore } from "react";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). First real
// consumers: ShellSidebar's per-group pinned-open state and AppSidebar's
// collapsed/expanded state - both a per-viewer convenience, not data that must be
// shared or read back by the server, so plain localStorage is the right layer (see
// .claude/rules/components-and-hooks.md Hooks #3 for the typeof window guard below).

const CHANGE_EVENT = "stored-flag-change";

function read(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    // Storage blocked (private browsing, quota, disabled by policy) is an expected,
    // non-exceptional condition here, not a bug - silent per general.md #9, logging it
    // would fire on every render in that mode.
    return false;
  }
}

function subscribe(listener: () => void) {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener("storage", listener);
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
      } catch {
        /* storage blocked: the flag lasts until reload only, through the event below */
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [key],
  );

  return [value, set];
}
