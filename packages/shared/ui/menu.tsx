"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "./cn";
import { Typography } from "./typography";

// Ported from the Archetype Group Design System mockup (/home/luong/new-intranet-mockup,
// 2026-12-01) - a generic dropdown/menu primitive (used by, e.g., an account menu or a
// product switcher), not tied to any one feature.

export type MenuPlacement = "bottom-end" | "bottom-start";

export interface MenuPoint {
  /** Viewport coordinates: the pointer of a right-click, or the corner of the focused element. */
  x: number;
  y: number;
}

interface MenuBaseProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  /** Minimum width in px. @default 180 */
  minWidth?: number;
}

/** A menu hangs from an element (`anchorRef`) or opens at a point (`point`), never both. */
type MenuAnchorProps =
  | {
      /** The element the menu hangs from (the trigger or its wrapper); clicks on it do not count as outside. */
      anchorRef: RefObject<HTMLElement | null>;
      /** `bottom-end` lines the menu's right edge up with the anchor's right edge. @default 'bottom-end' */
      placement?: MenuPlacement;
      point?: never;
    }
  | {
      /** Open at the pointer, for a right-click. Also closes when the page scrolls. */
      point: MenuPoint;
      anchorRef?: never;
      placement?: never;
    };

export type MenuProps = MenuBaseProps & MenuAnchorProps;

const MenuCloseContext = createContext<() => void>(() => {});

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 4;

/**
 * The one menu panel: portalled to the body (an `overflow: hidden` toolbar cannot clip
 * it), kept inside the window, flips above its anchor when there is no room below,
 * closes on Escape and on a click outside, and moves focus with the arrow keys. Rows
 * are `MenuItem`s, which close the menu when chosen.
 */
export function Menu({
  open,
  onClose,
  ariaLabel,
  children,
  className,
  minWidth = 180,
  anchorRef,
  placement = "bottom-end",
  point,
}: MenuProps) {
  const pointX = point?.x;
  const pointY = point?.y;
  const menuRef = useRef<HTMLDivElement>(null);
  // Callers pass inline arrows; the listeners must not be re-attached on every render.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;

    const update = () => {
      const width = Math.max(minWidth, menuRef.current?.offsetWidth ?? minWidth);
      const height = menuRef.current?.offsetHeight ?? 0;
      let preferredLeft: number;
      let top: number;
      let flipTop: number;
      if (pointX !== undefined && pointY !== undefined) {
        preferredLeft = pointX;
        top = pointY;
        flipTop = pointY - height;
      } else {
        const anchor = anchorRef?.current;
        if (!anchor) return;
        const rect = anchor.getBoundingClientRect();
        preferredLeft = placement === "bottom-end" ? rect.right - width : rect.left;
        top = rect.bottom + ANCHOR_GAP;
        flipTop = rect.top - height - ANCHOR_GAP;
      }
      const left = Math.max(
        VIEWPORT_MARGIN,
        Math.min(preferredLeft, window.innerWidth - width - VIEWPORT_MARGIN),
      );
      if (height > 0 && top + height > window.innerHeight - VIEWPORT_MARGIN)
        top = Math.max(VIEWPORT_MARGIN, flipTop);
      setPosition({ top, left });
    };

    update();
    // The size of the menu is known only after the first paint.
    const frame = window.requestAnimationFrame(update);
    const menu = menuRef.current;
    const observer =
      typeof ResizeObserver !== "undefined" && menu ? new ResizeObserver(update) : null;
    if (menu) observer?.observe(menu);
    window.addEventListener("resize", update);
    // A menu at a point stays where the pointer was, so it closes on scroll instead (below).
    if (pointX === undefined) window.addEventListener("scroll", update, true);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      setPosition(null);
    };
  }, [open, anchorRef, minWidth, placement, pointX, pointY]);

  useEffect(() => {
    if (!open) return;

    // `click` rather than `mousedown` so an item's onClick runs before the outside close.
    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (anchorRef?.current?.contains(target) || menuRef.current?.contains(target)) return;
      onCloseRef.current();
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onCloseRef.current();
      anchorRef?.current?.querySelector<HTMLElement>("button")?.focus();
    };
    const closeOnScroll = () => onCloseRef.current();

    // Deferred so the click that opened the menu does not close it straight away.
    const timer = window.setTimeout(() => {
      document.addEventListener("click", onDocumentClick);
      document.addEventListener("keydown", onKey);
    }, 0);
    if (pointX !== undefined) {
      window.addEventListener("scroll", closeOnScroll, true);
      window.addEventListener("blur", closeOnScroll);
    }
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("click", onDocumentClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("blur", closeOnScroll);
    };
  }, [open, anchorRef, pointX]);

  useEffect(() => {
    if (open)
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)')?.focus();
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const moveFocus = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );
    if (items.length === 0) return;
    event.preventDefault();
    const current = items.indexOf(document.activeElement as HTMLElement);
    let next = 0;
    if (event.key === "ArrowDown") next = (current + 1) % items.length;
    else if (event.key === "ArrowUp") next = (current - 1 + items.length) % items.length;
    else if (event.key === "End") next = items.length - 1;
    items[next]?.focus();
  };

  return createPortal(
    <MenuCloseContext.Provider value={onClose}>
      <div
        ref={menuRef}
        role="menu"
        aria-label={ariaLabel}
        style={{
          top: position?.top ?? 0,
          left: position?.left ?? 0,
          minWidth,
          visibility: position ? "visible" : "hidden",
        }}
        className={cn("ui-dropdown-panel fixed z-[200] p-1", className)}
        onKeyDown={moveFocus}
        onContextMenu={point ? (event) => event.preventDefault() : undefined}
      >
        {children}
      </div>
    </MenuCloseContext.Provider>,
    document.body,
  );
}

export interface MenuItemProps {
  onSelect: () => void;
  children: ReactNode;
  icon?: ReactNode;
  /** A destructive entry is red. */
  danger?: boolean;
  disabled?: boolean;
  className?: string;
}

/** One row of a `Menu`. Choosing it closes the menu first, then runs `onSelect`. */
export function MenuItem({
  onSelect,
  children,
  icon,
  danger = false,
  disabled = false,
  className,
}: MenuItemProps) {
  const closeMenu = useContext(MenuCloseContext);

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={() => {
        closeMenu();
        onSelect();
      }}
      className={cn(
        "motion-colors flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left outline-none",
        "hover:bg-neutral-100 focus-visible:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent",
        className,
      )}
    >
      {icon ? (
        <span className={cn("shrink-0", danger ? "text-error" : "text-neutral-500")}>{icon}</span>
      ) : null}
      <Typography
        as="span"
        size="sm"
        tone={danger ? "error" : "default"}
        className="min-w-0 flex-1"
      >
        {children}
      </Typography>
    </button>
  );
}
