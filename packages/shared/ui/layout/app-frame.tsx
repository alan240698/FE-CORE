"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MouseEvent, ReactNode } from "react";
import { Box } from "../atoms/box";
import { cn } from "../utils/cn";
import { FOCUSABLE_SELECTOR, useFocusTrap } from "../../hooks/useFocusTrap";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01), replacing the
// previous static AppShell (see packages/shared/index.ts's own comment on why). This
// is the slot-based frame every real page is built on: sidebar | (header → subheader
// → page → footer) | aside, with the sidebar becoming a drawer below the `md` width.
//
// Declarative-rendering pass (2026-12-02, same review as useFocusTrap.ts): the mobile
// drawer is now a real `aria-modal="true"` dialog (focus trap, initial focus, focus
// restored to whatever opened it, body scroll locked while it's open) - the same
// contract every other overlay in this package already has, just not previously
// applied here. `DrawerBackdrop`/`MainColumn` were split out below only for
// readability; neither is exported, so the rule-of-2 doesn't apply to them.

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

/** A press that leads somewhere (a page in the navigation), as opposed to one that opens a group or a menu.
 * Only `nav button` - every real nav row in this package is an `onSelect` button, not
 * an `<a>` (see shell-sidebar.tsx's own doc comment on why `href`/`next/link` support
 * was dropped); re-add `nav a` here too if that ever comes back. */
function isNavigation(target: EventTarget): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest("nav button");
  return Boolean(control && !control.hasAttribute("aria-expanded"));
}

const DRAWER_CLASS =
  "fixed inset-y-0 left-0 z-50 flex p-2 transition-transform duration-200 md:static md:z-auto md:translate-x-0 md:p-0 md:transition-none";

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
  // Stable regardless of `sidebarOpen` (the setter React gives us never changes), so
  // `context` below only ever produces a new object when `sidebarOpen` itself flips.
  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const context = useMemo<AppFrameContextValue>(
    () => ({ sidebarOpen, openSidebar, closeSidebar }),
    [sidebarOpen, openSidebar, closeSidebar],
  );

  const drawerRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // Keeps Tab cycling inside the drawer while it's open. Above `md` this never fires:
  // `AppHeader` only renders the button that calls `openSidebar` inside its own
  // `md:hidden` wrapper, so `sidebarOpen` has no way to be true while the sidebar is
  // showing as the static desktop column instead of a drawer.
  useFocusTrap(drawerRef, sidebarOpen);

  useEffect(() => {
    if (!sidebarOpen) return;
    previouslyFocused.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    drawerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
    return () => previouslyFocused.current?.focus();
  }, [sidebarOpen]);

  useEffect(() => {
    if (!sidebarOpen) return;
    // Scrollbar-width compensation, same technique as command-palette.tsx - without
    // it, a page with a visible vertical scrollbar shifts right by that width for as
    // long as the drawer (and its backdrop) are covering it.
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
    };
  }, [sidebarOpen]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && closeSidebar();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen, closeSidebar]);

  const onDrawerClickCapture = useCallback(
    (event: MouseEvent) => {
      if (isNavigation(event.target)) closeSidebar();
    },
    [closeSidebar],
  );

  return (
    <AppFrameContext.Provider value={context}>
      <Box className="flex h-dvh gap-2 overflow-hidden bg-surface-main p-2">
        {sidebarOpen ? <DrawerBackdrop onClose={closeSidebar} /> : null}
        <Box
          ref={drawerRef}
          role={sidebarOpen ? "dialog" : undefined}
          aria-modal={sidebarOpen ? true : undefined}
          className={cn(DRAWER_CLASS, sidebarOpen ? "translate-x-0" : "-translate-x-full")}
          onClickCapture={onDrawerClickCapture}
        >
          {sidebar}
        </Box>
        <MainColumn header={header} subheader={subheader} footer={footer}>
          {children}
        </MainColumn>
        {aside}
        {overlays}
      </Box>
    </AppFrameContext.Provider>
  );
}

interface DrawerBackdropProps {
  onClose: () => void;
}

/** The dimmed scrim behind the mobile drawer (`md:hidden` - the desktop column has
 * none); pressing it closes the drawer, same as Escape or picking a destination inside it. */
function DrawerBackdrop({ onClose }: DrawerBackdropProps) {
  return (
    <Box
      aria-hidden
      className="motion-drawer-backdrop fixed inset-0 z-40 bg-neutral-900/20 md:hidden"
      onClick={onClose}
    />
  );
}

interface MainColumnProps {
  header?: ReactNode;
  subheader?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

/** header → subheader → page → footer: the main column beside the sidebar. */
function MainColumn({ header, subheader, footer, children }: MainColumnProps) {
  return (
    <Box as="main" className="relative z-20 flex min-w-0 flex-1 flex-col gap-2">
      {header}
      {subheader}
      {children}
      {footer}
    </Box>
  );
}
