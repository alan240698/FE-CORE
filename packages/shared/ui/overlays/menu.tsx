"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";
import { uiDropdownPanel } from "../utils/ui-surface";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export const MENU_PLACEMENTS = ["bottom-end", "bottom-start"] as const;

export type MenuPlacement = (typeof MENU_PLACEMENTS)[number];

export interface MenuPoint {
  /** Viewport coordinates, e.g. the pointer position of a context menu. */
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

type MenuAnchorProps =
  | {
      anchorRef: RefObject<HTMLElement | null>;
      placement?: MenuPlacement;
      point?: never;
    }
  | {
      point: MenuPoint;
      anchorRef?: never;
      placement?: never;
    };

export type MenuProps = MenuBaseProps & MenuAnchorProps;

export interface MenuItemProps {
  onSelect: () => void;
  children: ReactNode;
  icon?: ReactNode;
  /** A destructive entry is red. */
  danger?: boolean;
  disabled?: boolean;
  className?: string;
}

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 4;
const DEFAULT_MIN_WIDTH = 180;

const MENU_ITEM_SELECTOR = '[role="menuitem"]:not(:disabled)';

// -----------------------------------------------------------------------------
// Context
// -----------------------------------------------------------------------------

const MenuCloseContext = createContext<() => void>(() => {});

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function getMenuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];

  return Array.from(menu.querySelectorAll<HTMLElement>(MENU_ITEM_SELECTOR));
}

function getMenuPosition({
  anchor,
  point,
  placement,
  width,
  height,
}: {
  anchor?: HTMLElement | null;
  point?: MenuPoint;
  placement: MenuPlacement;
  width: number;
  height: number;
}): { top: number; left: number } | null {
  let preferredLeft: number;
  let top: number;
  let flipTop: number;

  if (point) {
    preferredLeft = point.x;
    top = point.y;
    flipTop = point.y - height;
  } else {
    if (!anchor) return null;

    const rect = anchor.getBoundingClientRect();

    preferredLeft = placement === "bottom-end" ? rect.right - width : rect.left;

    top = rect.bottom + ANCHOR_GAP;
    flipTop = rect.top - height - ANCHOR_GAP;
  }

  const maxLeft = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);

  const left = Math.max(VIEWPORT_MARGIN, Math.min(preferredLeft, maxLeft));

  const hasRoomBelow = top + height <= window.innerHeight - VIEWPORT_MARGIN;

  if (!hasRoomBelow) {
    top = Math.max(VIEWPORT_MARGIN, flipTop);
  }

  const maxTop = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);

  top = Math.min(top, maxTop);

  return { top, left };
}

// -----------------------------------------------------------------------------
// Menu
// -----------------------------------------------------------------------------

/**
 * A shared menu panel that supports:
 * - Anchored dropdown menus
 * - Point-based context menus
 * - Viewport-aware positioning
 * - Outside click and Escape dismissal
 * - Arrow key navigation
 *
 * Use MenuItem as its direct interactive content.
 */
export function Menu({
  open,
  onClose,
  ariaLabel,
  children,
  className,
  minWidth = DEFAULT_MIN_WIDTH,
  anchorRef,
  placement = "bottom-end",
  point,
}: MenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  // Destructured to primitives (not the `point` object itself) so the positioning
  // effect below only re-runs when the actual coordinates change, not on every render
  // that happens to pass a new `point` object literal with the same x/y.
  const pointX = point?.x;
  const pointY = point?.y;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const closeMenu = useCallback(() => {
    onCloseRef.current();
  }, []);

  // ---------------------------------------------------------------------------
  // Positioning
  // ---------------------------------------------------------------------------

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      const menu = menuRef.current;

      if (!menu) return;

      const maxWidth = Math.max(0, window.innerWidth - VIEWPORT_MARGIN * 2);

      const width = Math.min(Math.max(minWidth, menu.offsetWidth), maxWidth);

      const height = menu.offsetHeight;

      const nextPosition = getMenuPosition({
        anchor: anchorRef?.current,
        point: pointX !== undefined && pointY !== undefined ? { x: pointX, y: pointY } : undefined,
        placement,
        width,
        height,
      });

      if (nextPosition) {
        setPosition(nextPosition);
      }
    };

    updatePosition();

    const frame = window.requestAnimationFrame(updatePosition);

    const menu = menuRef.current;

    const observer =
      typeof ResizeObserver !== "undefined" && menu ? new ResizeObserver(updatePosition) : null;

    if (menu) {
      observer?.observe(menu);
    }

    window.addEventListener("resize", updatePosition);

    if (pointX === undefined) {
      window.addEventListener("scroll", updatePosition, true);
    }

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, anchorRef, pointX, pointY, placement, minWidth]);

  // ---------------------------------------------------------------------------
  // Focus management
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const frame = window.requestAnimationFrame(() => {
      getMenuItems(menuRef.current)[0]?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [open]);

  // Restore focus when the menu closes.
  useEffect(() => {
    if (open) return;

    const previousFocus = previousFocusRef.current;
    previousFocusRef.current = null;

    if (previousFocus?.isConnected) {
      previousFocus.focus();
    }
  }, [open]);

  // ---------------------------------------------------------------------------
  // Dismissal
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      if (menuRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;

      closeMenu();
    };

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;

      event.preventDefault();
      closeMenu();
    };

    const closeOnContextScroll = () => {
      if (point) closeMenu();
    };

    const closeOnWindowBlur = () => {
      if (point) closeMenu();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    if (point) {
      window.addEventListener("scroll", closeOnContextScroll, true);
      window.addEventListener("blur", closeOnWindowBlur);
    }

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);

      window.removeEventListener("scroll", closeOnContextScroll, true);
      window.removeEventListener("blur", closeOnWindowBlur);
    };
  }, [open, anchorRef, point, closeMenu]);

  // ---------------------------------------------------------------------------
  // Keyboard navigation
  // ---------------------------------------------------------------------------

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = getMenuItems(menuRef.current);

    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLElement);

    let nextIndex: number | undefined;

    switch (event.key) {
      case "ArrowDown":
        nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
        break;

      case "ArrowUp":
        nextIndex =
          currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length;
        break;

      case "Home":
        nextIndex = 0;
        break;

      case "End":
        nextIndex = items.length - 1;
        break;

      default:
        return;
    }

    event.preventDefault();
    items[nextIndex]?.focus();
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (!open || typeof document === "undefined") {
    return null;
  }

  const maxWidth = `calc(100vw - ${VIEWPORT_MARGIN * 2}px)`;

  return createPortal(
    <MenuCloseContext.Provider value={closeMenu}>
      <div
        ref={menuRef}
        role="menu"
        aria-label={ariaLabel}
        tabIndex={-1}
        style={{
          top: position?.top ?? 0,
          left: position?.left ?? 0,
          minWidth,
          maxWidth,
          visibility: position ? "visible" : "hidden",
        }}
        className={cn(uiDropdownPanel, "fixed z-[200] overflow-y-auto p-1", className)}
        onKeyDown={handleKeyDown}
        onContextMenu={point ? (event) => event.preventDefault() : undefined}
      >
        {children}
      </div>
    </MenuCloseContext.Provider>,
    document.body,
  );
}

// -----------------------------------------------------------------------------
// MenuItem
// -----------------------------------------------------------------------------

/**
 * A selectable menu entry.
 * Closes the parent menu before calling onSelect.
 */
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
        "hover:bg-neutral-100 focus-visible:bg-neutral-100",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent",
        className,
      )}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className={cn("shrink-0", danger ? "text-error" : "text-neutral-500")}
        >
          {icon}
        </span>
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
