"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { Box } from "../atoms/box";
import { cn } from "../utils/cn";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01), replacing the
// previous static AppShell (see packages/shared/index.ts's own comment on why). This
// is the slot-based frame every real page is built on: sidebar | (header → subheader
// → page → footer) | aside, with the sidebar becoming a drawer below the `md` width.

export interface AppFrameProps {
  /** The left column, usually `AppSidebar`. Below the `md` width it becomes a drawer opened from the header. */
  sidebar: ReactNode;
  /** The top row of the main area, usually `AppHeader`. */
  header?: ReactNode;
  /** The row under the header, usually `Breadcrumb`. */
  subheader?: ReactNode;
  /** A panel docked on the right (an assistant, a detail pane); nothing is drawn when it is absent. */
  aside?: ReactNode;
  /** The row under the page, if the app has one. */
  footer?: ReactNode;
  /** Overlays that sit above everything (search, the new-tab dialog). */
  overlays?: ReactNode;
  /** The page itself, usually wrapped in `PageBody`; it is drawn straight on the background, not in a card. */
  children: ReactNode;
}

interface AppFrameContextValue {
  /** Whether the sidebar drawer is open; only matters below the `md` width, where the sidebar is a drawer. */
  sidebarOpen: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;
}

const AppFrameContext = createContext<AppFrameContextValue | null>(null);

/** The sidebar drawer of the nearest `AppFrame`; null outside one, so a header can be used on its own. */
export function useAppFrame(): AppFrameContextValue | null {
  return useContext(AppFrameContext);
}

/** A press that leads somewhere (a page in the navigation), as opposed to one that opens a group or a menu. */
function isNavigation(target: EventTarget): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest("nav a, nav button");
  return Boolean(control && !control.hasAttribute("aria-expanded"));
}

/** Sidebar | (header → subheader → page → footer) | aside. On a phone the sidebar slides in over the page. */
export function AppFrame({
  sidebar,
  header,
  subheader,
  aside,
  footer,
  overlays,
  children,
}: AppFrameProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const context = useMemo<AppFrameContextValue>(
    () => ({
      sidebarOpen,
      openSidebar: () => setSidebarOpen(true),
      closeSidebar: () => setSidebarOpen(false),
    }),
    [sidebarOpen],
  );

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setSidebarOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  return (
    <AppFrameContext.Provider value={context}>
      <Box className="flex h-dvh gap-2 overflow-hidden bg-surface-main p-2">
        {sidebarOpen ? (
          <Box
            aria-hidden
            className="motion-drawer-backdrop fixed inset-0 z-40 bg-neutral-900/20 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}
        <Box
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex p-2 transition-transform duration-200 md:static md:z-auto md:translate-x-0 md:p-0 md:transition-none",
            sidebarOpen ? "translate-x-0" : "-translate-x-full",
          )}
          onClickCapture={(event: MouseEvent) =>
            isNavigation(event.target) && setSidebarOpen(false)
          }
        >
          {sidebar}
        </Box>
        <Box as="main" className="relative z-20 flex min-w-0 flex-1 flex-col gap-2">
          {header}
          {subheader}
          {children}
          {footer}
        </Box>
        {aside}
        {overlays}
      </Box>
    </AppFrameContext.Provider>
  );
}
