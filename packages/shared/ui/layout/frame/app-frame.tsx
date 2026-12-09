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
import { Box } from "../../atoms/box";
import { cn } from "../../utils/cn";
import { uiScrimBackdrop } from "../../utils/ui-surface";
import { FOCUSABLE_SELECTOR, useFocusTrap } from "../../../hooks/useFocusTrap";
import { DESKTOP_QUERY, useMediaQuery } from "../../../hooks/useMediaQuery";

// Slot-based page frame: sidebar | (header → subheader → page → footer) | aside.
// Below `md` the sidebar is an `aria-modal` drawer (focus trap, focus restore, scroll
// lock). `isDesktop` is tracked separately so resizing past `md` with the drawer open
// never leaves modal behaviour stuck on the static desktop sidebar.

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
  /** `aria-label` of the phone drawer dialog (unused at/above `md`). Reuse the sidebar's
   * own label, e.g. `AppSidebar`'s `ariaLabel`. */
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

// A nav row or a menu entry (e.g. ProductSwitcher's, portalled but still a React child
// of the drawer). Nav rows are buttons, not links (add `nav a` if links return).
const NAVIGATION_SELECTOR = 'nav button, [role="menuitem"]';

/** A press that navigates, as opposed to one that opens a group or menu (only those
 * toggles carry `aria-expanded`). */
function isNavigation(target: EventTarget): boolean {
  if (!(target instanceof Element)) return false;
  const control = target.closest(NAVIGATION_SELECTOR);
  return Boolean(control && !control.hasAttribute("aria-expanded"));
}

// `md:` classes below must match DESKTOP_QUERY (Tailwind's `md`).
const DRAWER_CLASS =
  "fixed inset-y-0 left-0 z-50 flex p-2 transition-transform duration-200 motion-reduce:transition-none md:static md:z-auto md:translate-x-0 md:p-0 md:transition-none";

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
  // `false` on the server and during hydration; the `md:` classes already draw the
  // desktop sidebar before that.
  const isDesktop = useMediaQuery(DESKTOP_QUERY, false);

  // Entering desktop closes the drawer, so shrinking back doesn't reopen it.
  if (isDesktop && sidebarOpen) setSidebarOpen(false);

  // Stable callbacks: `context` only changes when `sidebarOpen` flips.
  const openSidebar = useCallback(() => setSidebarOpen(true), []);
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const context = useMemo<AppFrameContextValue>(
    () => ({ sidebarOpen, openSidebar, closeSidebar }),
    [sidebarOpen, openSidebar, closeSidebar],
  );

  // Always false at/above `md`, even if `sidebarOpen` is briefly stale.
  const isDrawerOpen = sidebarOpen && !isDesktop;
  // Closed off-screen drawer: drop it from the tab order so Tab never lands on hidden content.
  const drawerInert = !isDesktop && !isDrawerOpen;

  const drawerRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useFocusTrap(drawerRef, isDrawerOpen);

  useEffect(() => {
    if (!isDrawerOpen) return;
    previouslyFocused.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Fall back to the container (`tabIndex={-1}`): focus left behind the backdrop
    // would let Tab escape the trap.
    const target = drawerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
    (target ?? drawerRef.current)?.focus();
    return () => {
      // Skip if the opener was removed from the document meanwhile.
      const node = previouslyFocused.current;
      if (node?.isConnected) node.focus();
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    // Pad by the scrollbar width so the page doesn't shift when scrolling is locked.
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
    // Window = last in the bubble path: an open menu/palette inside handles Escape first
    // (and marks it handled), so one Escape closes only that.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) closeSidebar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDrawerOpen, closeSidebar]);

  const onDrawerClickCapture = (event: MouseEvent) => {
    if (isNavigation(event.target)) closeSidebar();
  };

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
        {/* Behind the modal drawer: out of reach of Tab and screen readers. Overlays stay
            reachable - one can be opened from inside the drawer. */}
        <MainColumn header={header} subheader={subheader} footer={footer} inert={isDrawerOpen}>
          {children}
        </MainColumn>
        {aside ? (
          <Box className="contents" inert={isDrawerOpen}>
            {aside}
          </Box>
        ) : null}
        {overlays}
      </Box>
    </AppFrameContext.Provider>
  );
}

interface DrawerBackdropProps {
  onClose: () => void;
}

/** Scrim behind the mobile drawer; pressing it closes the drawer. */
function DrawerBackdrop({ onClose }: DrawerBackdropProps) {
  return (
    <Box aria-hidden className={cn("fixed z-40 md:hidden", uiScrimBackdrop)} onClick={onClose} />
  );
}

interface MainColumnProps {
  header?: ReactNode;
  subheader?: ReactNode;
  footer?: ReactNode;
  inert: boolean;
  children: ReactNode;
}

/** header → subheader → page → footer: the main column beside the sidebar. Only the page
 * is `<main>`, so the header stays a banner landmark and the tabs aren't main content. */
function MainColumn({ header, subheader, footer, inert, children }: MainColumnProps) {
  return (
    <Box inert={inert} className="relative z-20 flex min-w-0 flex-1 flex-col gap-2">
      {header}
      {subheader}
      <Box as="main" className="flex min-h-0 flex-1 flex-col gap-2">
        {children}
      </Box>
      {footer}
    </Box>
  );
}
