"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { MouseEvent, ReactNode } from "react";
import { Box } from "../../atoms/box";
import { cn } from "../../utils/cn";
import { uiScrimBackdrop } from "../../utils/ui-surface";
import { FOCUSABLE_SELECTOR, useFocusTrap } from "../../../hooks/useFocusTrap";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01), replacing the
// previous static AppShell (see packages/shared/index.ts's own comment on why). This
// is the slot-based frame every real page is built on: sidebar | (header → subheader
// → page → footer) | aside, with the sidebar becoming a drawer below the `md` width.
//
// Declarative-rendering pass (2026-12-02): the mobile drawer is a real `aria-modal`
// dialog (accessible name, focus trap, initial focus with a container fallback, focus
// restoration with a disconnected-node fallback, body scroll lock) - the same contract
// every other overlay in this package already has. `isDesktop` is tracked explicitly
// via `matchMedia` on Tailwind's `md` (packages/tailwind-config/theme.css has no
// `--breakpoint-*` override, so this is still the framework default 768px) instead of
// trusting `sidebarOpen` alone - without it, opening the drawer on a phone and then
// resizing past `md` left the dialog role/aria-modal/focus-trap/scroll-lock stuck on
// over what's now the static desktop sidebar, a real "accidental desktop modal state"
// bug an audit caught. `DrawerBackdrop`/`MainColumn` are split out below only for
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
  /** Accessible name for the sidebar drawer dialog on a phone (its `aria-label` - never
   * shown as visible text, and unused at/above `md`, where the sidebar is a static
   * landmark rather than a dialog). Reuse whatever string already names `sidebar`
   * itself (e.g. `AppSidebar`'s own `ariaLabel`) - it's the same navigation either way. */
  sidebarDialogLabel: string;
  /** The page itself, usually wrapped in `PageBody`; it is drawn straight on the background, not in a card. */
  children: ReactNode;
}

interface AppFrameContextValue {
  /** Whether the sidebar drawer is open; only ever true below the `md` width, where the sidebar is a drawer. */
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
 * was dropped); re-add `nav a` here too if that ever comes back. The `aria-expanded`
 * exclusion is a real contract, not a guess: shell-sidebar.tsx's group-toggle button is
 * the only nav button that ever carries it - a real leaf `onSelect` button never does. */
function isNavigation(target: EventTarget): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest("nav button");
  return Boolean(control && !control.hasAttribute("aria-expanded"));
}

// Tailwind v4's default (packages/tailwind-config/theme.css has no `--breakpoint-*`
// override) - keep this in sync with the `md:` classes below if that ever changes.
const DESKTOP_QUERY = "(min-width: 768px)";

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
  sidebarDialogLabel,
  children,
}: AppFrameProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  // Runs before paint (same convention as shell-sidebar.tsx/menu.tsx/
  // notifications-menu.tsx's own useLayoutEffect) so there's never a visible frame
  // where the sidebar is wrongly treated as a closed mobile drawer on a desktop load.
  // Also the single source of truth that resets `sidebarOpen` the moment the viewport
  // crosses into desktop - without this, shrinking back below `md` later would make
  // the drawer silently reappear open, from state nobody asked for anymore.
  useLayoutEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const sync = () => {
      setIsDesktop(query.matches);
      if (query.matches) setSidebarOpen(false);
    };
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // Stable regardless of `sidebarOpen`/`isDesktop` (the setter React gives us never
  // changes), so `context` below only ever produces a new object when `sidebarOpen`
  // itself flips.
  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const context = useMemo<AppFrameContextValue>(
    () => ({ sidebarOpen, openSidebar, closeSidebar }),
    [sidebarOpen, openSidebar, closeSidebar],
  );

  // The one flag everything below actually cares about: "is the sidebar currently
  // acting as an open modal drawer" - always false at/above `md` even if `sidebarOpen`
  // is momentarily stale, so nothing downstream can ever show dialog/focus-trap/
  // scroll-lock behavior over the static desktop sidebar.
  const isDrawerOpen = sidebarOpen && !isDesktop;
  // Only true below `md` while closed - the real off-screen (`-translate-x-full`)
  // state, where the drawer's content must drop out of the tab order so a keyboard
  // user can never Tab into something invisible. Never true at/above `md`, where the
  // same DOM is the real, visible, always-interactive static sidebar.
  const drawerInert = !isDesktop && !isDrawerOpen;

  const drawerRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useFocusTrap(drawerRef, isDrawerOpen);

  useEffect(() => {
    if (!isDrawerOpen) return;
    previouslyFocused.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Falls back to the dialog container itself (it has `tabIndex={-1}` below) when
    // `sidebar` happens to render nothing focusable - otherwise focus would stay on
    // whatever opened the drawer, behind the backdrop, and Tab would escape the trap
    // entirely (the trap only intercepts keydowns bubbling through this container).
    const target = drawerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (target ?? drawerRef.current)?.focus();
    return () => {
      // No-ops (rather than silently focusing <body>) if whatever opened the drawer
      // is no longer in the document by the time it closes - `.focus()` on a
      // disconnected node already does nothing in every real browser, this just makes
      // that fallback explicit instead of accidental.
      const node = previouslyFocused.current;
      if (node?.isConnected) node.focus();
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isDrawerOpen) return;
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
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && closeSidebar();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDrawerOpen, closeSidebar]);

  const onDrawerClickCapture = useCallback(
    (event: MouseEvent) => {
      if (isNavigation(event.target)) closeSidebar();
    },
    [closeSidebar],
  );

  return (
    <AppFrameContext.Provider value={context}>
      <Box className="flex h-dvh gap-2 overflow-hidden bg-surface-main p-2">
        {isDrawerOpen ? <DrawerBackdrop onClose={closeSidebar} /> : null}
        <Box
          ref={drawerRef}
          tabIndex={-1}
          role={isDrawerOpen ? "dialog" : undefined}
          aria-modal={isDrawerOpen ? true : undefined}
          aria-label={isDrawerOpen ? sidebarDialogLabel : undefined}
          inert={drawerInert}
          className={cn(DRAWER_CLASS, isDrawerOpen ? "translate-x-0" : "-translate-x-full")}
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
    <Box aria-hidden className={cn("fixed z-40 md:hidden", uiScrimBackdrop)} onClick={onClose} />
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
