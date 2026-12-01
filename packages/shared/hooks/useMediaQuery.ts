"use client";

import { useSyncExternalStore } from "react";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). First real
// consumer: NewTabDialog/SidebarSearch switching between the desktop 3-column layout
// and the phone bottom-sheet.

/** The width at which the layout switches from the phone layout to the desktop one - Tailwind's `md`. */
export const DESKTOP_QUERY = "(min-width: 768px)";

/** Whether the media query matches; `serverValue` on the server and in the first render, which cannot measure the window. */
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}
