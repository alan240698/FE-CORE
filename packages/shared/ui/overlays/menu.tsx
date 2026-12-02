"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "../utils/cn";
import { Typography } from "../atoms/typography";
import { uiDropdownPanel } from "../utils/ui-surface";
import { FOCUSABLE_SELECTOR } from "../../hooks/useFocusTrap";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). Re-added after an
// earlier pass deleted it for having 0 real consumer (rule-of-2, see
// packages/shared/index.ts's own comment on that) - its first real consumer is now
// ProductSwitcher's dropdown.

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

const MenuCloseContext = createContext<() => void>(() => {});

const VIEWPORT_MARGIN = 8;
const ANCHOR_GAP = 4;

/**
 * The one menu panel: portalled to the body, kept inside the window, flips above its
 * anchor when there is no room below, closes on Escape and on a click outside, and
 * moves focus with the arrow keys. Rows are `MenuItem`s, which close the menu when chosen.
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
      if (height > 0 && top + height > window.innerHeight - VIEWPORT_MARGIN) {
        top = Math.max(VIEWPORT_MARGIN, flipTop);
      }
      setPosition({ top, left });
    };

    update();
    const frame = window.requestAnimationFrame(update);
    const menu = menuRef.current;
    const observer =
      typeof ResizeObserver !== "undefined" && menu ? new ResizeObserver(update) : null;
    if (menu) observer?.observe(menu);
    window.addEventListener("resize", update);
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

    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (anchorRef?.current?.contains(target) || menuRef.current?.contains(target)) return;
      onCloseRef.current();
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      onCloseRef.current();
      anchorRef?.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
    };
    const closeOnScroll = () => onCloseRef.current();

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
        className={cn(uiDropdownPanel, "fixed z-[200] p-1", className)}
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
