"use client";

import { useSyncExternalStore } from "react";

/** Phone/desktop layout switch width (Tailwind's `md`). */
export const DESKTOP_QUERY = "(min-width: 768px)";

interface QueryListeners {
  list: MediaQueryList;
  listeners: Set<() => void>;
  onChange: () => void;
}

// One `change` listener per query, shared by every mounted hook using it; dropped with
// its last subscriber.
const activeQueries = new Map<string, QueryListeners>();

// Stable `subscribe` per query: a new function each render would make React
// unsubscribe and resubscribe on every render.
const subscribers = new Map<string, (listener: () => void) => () => void>();

function getSubscribe(query: string) {
  let subscribe = subscribers.get(query);
  if (subscribe) return subscribe;

  subscribe = (listener) => {
    let entry = activeQueries.get(query);
    if (!entry) {
      const list = window.matchMedia(query);
      const listeners = new Set<() => void>();
      const onChange = () => listeners.forEach((notify) => notify());
      list.addEventListener("change", onChange);
      entry = { list, listeners, onChange };
      activeQueries.set(query, entry);
    }

    const current = entry;
    current.listeners.add(listener);
    return () => {
      current.listeners.delete(listener);
      if (current.listeners.size > 0) return;
      current.list.removeEventListener("change", current.onChange);
      activeQueries.delete(query);
    };
  };
  subscribers.set(query, subscribe);
  return subscribe;
}

function getMatches(query: string): boolean {
  return (activeQueries.get(query)?.list ?? window.matchMedia(query)).matches;
}

/** Whether the query matches; `serverValue` on the server and during hydration. */
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    getSubscribe(query),
    () => getMatches(query),
    () => serverValue,
  );
}
