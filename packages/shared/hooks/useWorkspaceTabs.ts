"use client";

import { useCallback, useEffect, useState } from "react";

// New (2026-12-01), not ported from the template - the template's own tab/pinned/
// recent system (see its app/_demo/LayoutDemo.tsx) is plain React state, which does
// not survive a real navigation. archetype-frontend's shell/it-ticket are separate
// Next.js apps on separate origins-under-one-domain (Multi-Zones, see root
// CLAUDE.md) - a cross-zone "tab switch" is always a full page reload, so the tab/
// pinned/recent list must live in localStorage (shared by both zones, same origin)
// instead of React state. First real consumers: apps/shell and apps/it-ticket's own
// `app/providers.tsx` (≥2, satisfies the rule-of-2).
//
// This hook only tracks STATE (which pages are open, pinned, recently visited) - it
// never navigates. Actually moving to a page (same-zone `router.push`, cross-zone
// `window.location`) is the caller's job, same split as AppSidebarNavItem's own
// `external` flag.

const STORAGE_KEY = "archetype.workspace.v1";
const MAX_RECENTS = 5;

interface WorkspaceState {
  /** Open page ids, in tab order. */
  tabIds: string[];
  activeTabId: string;
  pinnedIds: string[];
  recentIds: string[];
}

function readState(fallbackPageId: string): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw)
      return {
        tabIds: [fallbackPageId],
        activeTabId: fallbackPageId,
        pinnedIds: [],
        recentIds: [],
      };
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const tabIds =
      Array.isArray(parsed.tabIds) && parsed.tabIds.length > 0 ? parsed.tabIds : [fallbackPageId];
    return {
      tabIds,
      activeTabId: typeof parsed.activeTabId === "string" ? parsed.activeTabId : fallbackPageId,
      pinnedIds: Array.isArray(parsed.pinnedIds) ? parsed.pinnedIds : [],
      recentIds: Array.isArray(parsed.recentIds) ? parsed.recentIds : [],
    };
  } catch {
    // Storage blocked, or a stale/tampered JSON value from an older shape - an
    // expected, non-exceptional condition (same reasoning as useStoredFlag.ts's own
    // catch), not a bug to log: a bad stored value should never break the page.
    return { tabIds: [fallbackPageId], activeTabId: fallbackPageId, pinnedIds: [], recentIds: [] };
  }
}

function writeState(state: WorkspaceState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage blocked: the workspace lasts for this tab only */
  }
}

function recordRecent(recentIds: string[], pageId: string): string[] {
  return [pageId, ...recentIds.filter((id) => id !== pageId)].slice(0, MAX_RECENTS);
}

/**
 * The open tabs, the pinned pages and the recently visited pages, kept in
 * localStorage so they survive a real navigation (including a cross-zone one).
 * `currentPageId` is the page the app is actually showing right now (computed by the
 * caller, e.g. from `usePathname()`) - every render reconciles it into the open tabs
 * and the active tab, so a direct link, the back button, or a non-tab-strip
 * navigation all stay in sync.
 */
export function useWorkspaceTabs(currentPageId: string) {
  // Deterministic on the server and the first client render (no localStorage there) -
  // avoids a hydration mismatch; the real stored state is read right after, below.
  const [state, setState] = useState<WorkspaceState>(() => ({
    tabIds: [currentPageId],
    activeTabId: currentPageId,
    pinnedIds: [],
    recentIds: [],
  }));
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readState(currentPageId);
    // `stored.activeTabId` is whatever page was active LAST, possibly in the OTHER
    // zone (localStorage is shared cross-zone, see this hook's own doc comment) - it
    // must never be adopted as-is here. Doing so used to open a 1-render window where
    // this hook reported a foreign `activeTabId` before the reconciliation effect
    // below corrected it back; the caller's own "redirect when activeTabId !==
    // currentPageId" effect (providers.tsx) could act on that transient wrong value
    // first and hard-navigate away (`window.location.href`) - a real, reproduced
    // infinite shell<->it-ticket redirect loop. Normalizing it to `currentPageId`
    // immediately, in this same first update, closes that window entirely.
    const tabIds = stored.tabIds.includes(currentPageId)
      ? stored.tabIds
      : [...stored.tabIds, currentPageId];
    // The page showing right now is, by definition, the most recently visited one -
    // recorded here too (not just by the reconciliation effect below), so the very
    // first page of a fresh session is never missing from `recentIds`.
    setState({
      ...stored,
      tabIds,
      activeTabId: currentPageId,
      recentIds: recordRecent(stored.recentIds, currentPageId),
    });
    setHydrated(true);
    // Only on mount - `currentPageId` changes afterwards are reconciled by the effect below instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keeps the open tabs/active tab/recents in sync with whatever page is really showing.
  useEffect(() => {
    if (!hydrated) return;
    setState((prev) => {
      const tabIds = prev.tabIds.includes(currentPageId)
        ? prev.tabIds
        : [...prev.tabIds, currentPageId];
      if (prev.activeTabId === currentPageId && tabIds === prev.tabIds) return prev;
      return {
        ...prev,
        tabIds,
        activeTabId: currentPageId,
        recentIds: recordRecent(prev.recentIds, currentPageId),
      };
    });
  }, [currentPageId, hydrated]);

  useEffect(() => {
    if (hydrated) writeState(state);
  }, [state, hydrated]);

  // Closing a tab only updates which tab SHOULD be active - it does not navigate.
  // When the closed tab was the active one, `activeTabId` now points at its neighbour
  // while `currentPageId` (the real route) hasn't changed yet; the caller's own
  // effect (comparing `activeTabId` to `currentPageId`) is what actually navigates
  // there, same as any other "open this page" action - see this hook's own doc
  // comment for why navigation is never done inside this package.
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
      prev.pinnedIds.includes(pageId) ? prev : { ...prev, pinnedIds: [...prev.pinnedIds, pageId] },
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
