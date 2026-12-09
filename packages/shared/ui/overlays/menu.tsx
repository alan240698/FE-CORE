"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";
import { uiDropdownPanel } from "../utils/ui-surface";
import { getNextListIndex, isListNavigationKey } from "./list-navigation";
import { foldSearchText } from "./search-text";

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
  /** Id of the menu element, for the trigger's `aria-controls`. */
  id?: string;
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
  /**
   * Makes the entry one choice of a set (role="menuitemradio" with aria-checked), e.g.
   * the current product. Omit for a plain action.
   */
  checked?: boolean;
  disabled?: boolean;
  className?: string;
}

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 4;
const DEFAULT_MIN_WIDTH = 180;

const MENU_ITEM_SELECTOR =
  '[role="menuitem"]:not(:disabled), [role="menuitemradio"]:not(:disabled)';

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

/** A printable character typed without a modifier: typeahead input. */
function isTypeaheadKey(event: KeyboardEvent): boolean {
  return (
    event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey
  );
}

/** The next item after `current` (wrapping) whose text starts with `char`. */
function findTypeaheadIndex(items: HTMLElement[], current: number, char: string): number {
  const folded = foldSearchText(char);

  for (let step = 1; step <= items.length; step += 1) {
    const index = (current + step) % items.length;
    const text = foldSearchText(items[index]?.textContent?.trim() ?? "");

    if (text.startsWith(folded)) return index;
  }

  return -1;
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
 * Menu panel (WAI-ARIA menu pattern): anchored dropdown or point-based context menu,
 * viewport-aware, dismissed by outside click/Escape/Tab, with arrow, Home/End and
 * typeahead navigation. Children are MenuItems. The trigger is the caller's: give it
 * `aria-haspopup="menu"` and `aria-expanded`.
 */
export function Menu({
  open,
  onClose,
  ariaLabel,
  id,
  children,
  className,
  minWidth = DEFAULT_MIN_WIDTH,
  anchorRef,
  placement = "bottom-end",
  point,
}: MenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  // Primitives, not `point`, so effects re-run only when x/y actually change.
  const pointX = point?.x;
  const pointY = point?.y;
  const isContextMenu = point !== undefined;

  // Effects read the latest onClose without re-subscribing when the caller passes a
  // new function each render.
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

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

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    // After positioning has made the menu visible: a hidden element can't take focus.
    // The menu itself when it has no enabled item, so its keys (Escape) still work.
    const frame = window.requestAnimationFrame(() => {
      (getMenuItems(menuRef.current)[0] ?? menuRef.current)?.focus();
    });

    // On close and on unmount (a caller may unmount instead of passing open={false}):
    // focus returns to the opener, unless it already moved elsewhere (an outside click
    // on another control).
    return () => {
      window.cancelAnimationFrame(frame);

      const focusIsLost = !document.activeElement || document.activeElement === document.body;

      if (focusIsLost && previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, [open]);

  // ---------------------------------------------------------------------------
  // Dismissal
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!open) return;

    const closeMenu = () => onCloseRef.current();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      if (menuRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;

      closeMenu();
    };

    document.addEventListener("pointerdown", handlePointerDown);

    // A context menu belongs to the spot it was opened on: scrolling or leaving the
    // window makes it stale.
    if (isContextMenu) {
      window.addEventListener("scroll", closeMenu, true);
      window.addEventListener("blur", closeMenu);
    }

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("scroll", closeMenu, true);
      window.removeEventListener("blur", closeMenu);
    };
  }, [open, anchorRef, isContextMenu]);

  // ---------------------------------------------------------------------------
  // Keyboard navigation
  // ---------------------------------------------------------------------------

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      // Marked handled: an enclosing drawer must not close on the same press.
      event.preventDefault();
      onClose();
      return;
    }

    if (event.key === "Tab") {
      // The menu is portaled to the end of <body>: Tab would leave the page. Close and
      // let focus return to the trigger instead.
      event.preventDefault();
      onClose();
      return;
    }

    const items = getMenuItems(menuRef.current);
    const currentIndex = items.findIndex((item) => item === document.activeElement);

    let nextIndex: number | null = null;

    if (isListNavigationKey(event.key)) {
      nextIndex = getNextListIndex(event.key, currentIndex, items.length);
    } else if (isTypeaheadKey(event)) {
      const found = findTypeaheadIndex(items, currentIndex, event.key);
      nextIndex = found === -1 ? null : found;
    } else {
      return;
    }

    event.preventDefault();

    if (nextIndex !== null) {
      items[nextIndex]?.focus();
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (!open || typeof document === "undefined") {
    return null;
  }

  const maxWidth = `calc(100vw - ${VIEWPORT_MARGIN * 2}px)`;

  return createPortal(
    <MenuCloseContext.Provider value={onClose}>
      <div
        ref={menuRef}
        id={id}
        role="menu"
        aria-label={ariaLabel}
        aria-orientation="vertical"
        tabIndex={-1}
        style={{
          top: position?.top ?? 0,
          left: position?.left ?? 0,
          minWidth,
          maxWidth,
          visibility: position ? "visible" : "hidden",
        }}
        className={cn(
          uiDropdownPanel,
          "fixed z-[200] overflow-y-auto p-1 focus:outline-none",
          className,
        )}
        onKeyDown={handleKeyDown}
        onContextMenu={isContextMenu ? (event) => event.preventDefault() : undefined}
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

/** A menu entry; closes the menu before calling onSelect. */
export function MenuItem({
  onSelect,
  children,
  icon,
  danger = false,
  checked,
  disabled = false,
  className,
}: MenuItemProps) {
  const closeMenu = useContext(MenuCloseContext);

  return (
    <button
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={checked}
      // Roving focus: arrows move between items, Tab leaves the menu.
      tabIndex={-1}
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
        className="min-w-0 flex-1 break-words"
      >
        {children}
      </Typography>
    </button>
  );
}
