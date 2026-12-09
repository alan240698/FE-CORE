"use client";

import { useCallback, useEffect, useState } from "react";

// Every zone is a separate Next.js app: switching zones is a full page load, so the
// workspace (open tabs, pins, recents) lives in localStorage (same origin = shared by
// every zone). This hook only tracks state; navigating is the caller's job.

/** Bump the version when the stored shape changes; older keys are then ignored. */
const STORAGE_PREFIX = "archetype.workspace.v2";
/** The pre-v2 key: one workspace for whoever used the browser. Removed on sight. */
const LEGACY_STORAGE_KEY = "archetype.workspace.v1";

const MAX_TABS = 20;
const MAX_PINNED = 20;
const MAX_RECENTS = 5;
/** Longest page id accepted from storage - real ids are short; anything else is junk. */
const MAX_PAGE_ID_LENGTH = 100;

interface WorkspaceState {
  /** Open page ids, in tab order. */
  tabIds: string[];
  activeTabId: string;
  pinnedIds: string[];
  recentIds: string[];
}

function storageKey(scope: string): string {
  return `${STORAGE_PREFIX}:${scope}`;
}

function initialState(pageId: string): WorkspaceState {
  return { tabIds: [pageId], activeTabId: pageId, pinnedIds: [], recentIds: [] };
}

/** Only short, unique strings, at most `max` of them - stored data is untrusted. */
function pageIds(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter(
    (id): id is string =>
      typeof id === "string" && id.length > 0 && id.length <= MAX_PAGE_ID_LENGTH,
  );
  return [...new Set(ids)].slice(0, max);
}

function readState(scope: string, fallbackPageId: string): WorkspaceState {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = localStorage.getItem(storageKey(scope));
    if (!raw) return initialState(fallbackPageId);

    const parsed = JSON.parse(raw) as Partial<Record<keyof WorkspaceState, unknown>>;
    const tabIds = pageIds(parsed.tabIds, MAX_TABS);
    return {
      tabIds: tabIds.length > 0 ? tabIds : [fallbackPageId],
      activeTabId: fallbackPageId,
      pinnedIds: pageIds(parsed.pinnedIds, MAX_PINNED),
      recentIds: pageIds(parsed.recentIds, MAX_RECENTS),
    };
  } catch {
    // Storage blocked or a malformed value: start fresh, never break the page.
    return initialState(fallbackPageId);
  }
}

function writeState(scope: string, state: WorkspaceState) {
  try {
    localStorage.setItem(storageKey(scope), JSON.stringify(state));
  } catch {
    // Storage blocked: the workspace lasts for this page only.
  }
}

/** Removes a user's stored workspace (call on sign-out). */
export function clearWorkspaceTabs(scope: string): void {
  try {
    localStorage.removeItem(storageKey(scope));
  } catch {
    // Storage blocked: nothing was stored either.
  }
}

function recordRecent(recentIds: string[], pageId: string): string[] {
  return [pageId, ...recentIds.filter((id) => id !== pageId)].slice(0, MAX_RECENTS);
}

/** `pageId` as the open, active and most recent page of `state`. */
function withCurrentPage(state: WorkspaceState, pageId: string): WorkspaceState {
  const isOpen = state.tabIds.includes(pageId);
  if (isOpen && state.activeTabId === pageId && state.recentIds[0] === pageId) return state;
  return {
    ...state,
    tabIds: isOpen ? state.tabIds : [...state.tabIds, pageId].slice(-MAX_TABS),
    activeTabId: pageId,
    recentIds: recordRecent(state.recentIds, pageId),
  };
}

/**
 * The open tabs, pinned pages and recently visited pages of ONE user, kept in
 * localStorage so they survive a full page load (including a cross-zone one).
 *
 * `currentPageId`: the page the app shows right now - always reconciled into the tabs,
 * so a direct link or the back button stays in sync. `scope`: who the workspace belongs
 * to (the user id); while it is unknown (session not restored yet, signed out) nothing
 * is read or stored, so one person never sees another's history on a shared browser.
 */
export function useWorkspaceTabs(currentPageId: string, scope?: string) {
  // Deterministic on the server and the first client render (no storage there).
  const [state, setState] = useState<WorkspaceState>(() => initialState(currentPageId));
  const [loadedScope, setLoadedScope] = useState<string | undefined>(undefined);

  // Load the user's stored workspace whenever the user becomes known or changes. The
  // stored active tab is never adopted: it may belong to another zone, and following it
  // would navigate away (see the caller's "activeTabId !== currentPageId" effect).
  useEffect(() => {
    if (scope === undefined) {
      setLoadedScope(undefined);
      setState(initialState(currentPageId));
      return;
    }
    setState(withCurrentPage(readState(scope, currentPageId), currentPageId));
    setLoadedScope(scope);
    // Only on a scope change - page changes are reconciled by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scope changes only
  }, [scope]);

  useEffect(() => {
    setState((prev) => withCurrentPage(prev, currentPageId));
  }, [currentPageId]);

  useEffect(() => {
    if (scope !== undefined && loadedScope === scope) writeState(scope, state);
  }, [state, scope, loadedScope]);

  // Closing the active tab only moves `activeTabId` to a neighbour; the caller's effect
  // performs the navigation.
  const closeTab = useCallback((pageId: string) => {
    setState((prev) => {
      if (prev.tabIds.length <= 1) return prev;
      const index = prev.tabIds.indexOf(pageId);
      if (index === -1) return prev;
      const tabIds = prev.tabIds.filter((id) => id !== pageId);
      const activeTabId =
        prev.activeTabId !== pageId
          ? prev.activeTabId
          : (tabIds[index] ?? tabIds[index - 1] ?? tabIds[0] ?? pageId);
      return { ...prev, tabIds, activeTabId };
    });
  }, []);

  const pinPage = useCallback((pageId: string) => {
    setState((prev) =>
      prev.pinnedIds.includes(pageId) || prev.pinnedIds.length >= MAX_PINNED
        ? prev
        : { ...prev, pinnedIds: [...prev.pinnedIds, pageId] },
    );
  }, []);

  const unpinPage = useCallback((pageId: string) => {
    setState((prev) => ({ ...prev, pinnedIds: prev.pinnedIds.filter((id) => id !== pageId) }));
  }, []);

  const movePin = useCallback((pageId: string, by: -1 | 1) => {
    setState((prev) => {
      const index = prev.pinnedIds.indexOf(pageId);
      const target = index + by;
      if (index === -1 || target < 0 || target >= prev.pinnedIds.length) return prev;
      const pinnedIds = [...prev.pinnedIds];
      const [moved] = pinnedIds.splice(index, 1);
      if (moved === undefined) return prev;
      pinnedIds.splice(target, 0, moved);
      return { ...prev, pinnedIds };
    });
  }, []);

  return {
    tabIds: state.tabIds,
    activeTabId: state.activeTabId,
    pinnedIds: state.pinnedIds,
    recentIds: state.recentIds,
    closeTab,
    pinPage,
    unpinPage,
    movePin,
  };
}
