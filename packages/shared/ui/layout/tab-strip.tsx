"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, RefObject } from "react";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { Typography } from "../atoms/typography";
import { Menu, MenuItem } from "../overlays/menu";
import type { MenuPoint } from "../overlays/menu";
import { cn } from "../utils/cn";
import { uiDividerLine, uiFocusRing, uiMutedIcon } from "../utils/ui-surface";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const SCROLL_STEP = 200;
const SCROLL_THRESHOLD = 1;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const TAB_ICON_SIZE = 14;
const TAB_ICON_STROKE_WIDTH = 1.75;
const CONTEXT_MENU_MIN_WIDTH = 208;
const MIDDLE_BUTTON = 1;

const TAB_SELECTOR = '[role="tab"]';
const ORIGIN: MenuPoint = { x: 0, y: 0 };

// Keys a tab handles: arrows/Home/End move focus (manual activation, since activating
// navigates), Enter/Space activate, Delete/Backspace close.
const CLOSE_KEYS = new Set(["Delete", "Backspace"]);
const ACTIVATE_KEYS = new Set(["Enter", " "]);

const TAB_STYLES = {
  container: cn(
    "group flex h-8 w-[180px] min-w-[44px] shrink cursor-pointer items-center self-center rounded-full border",
    uiFocusRing,
  ),
  content: "flex h-8 min-w-0 flex-1 items-center gap-1.5 px-2",
  icon: "shrink-0",
  closeButton:
    "mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full [&>svg]:size-3.5",
  closeIcon: "shrink-0",
  divider: "mx-0.5 flex h-8 shrink-0 items-center self-center",
  dividerLine: uiDividerLine,
} as const;

const TAB_TONE = {
  active: {
    box: "tab-brand-active border-transparent shadow-xs",
    text: "text-on-accent",
    closeIcon: "text-on-accent/80 hover:text-on-accent",
  },
  inactive: {
    box: "border-transparent hover:bg-neutral-100",
    text: "text-neutral-500",
    closeIcon: "text-neutral-400 hover:text-neutral-900",
  },
} as const;

const SCROLL_BUTTON_CLASS = uiMutedIcon;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface TabStripTab {
  id: string;
  label: string;
  icon?: LucideIcon;
}

export interface TabStripAction {
  label: string;
  onSelect: () => void;
}

export interface TabStripProps {
  tabs: TabStripTab[];
  activeId: string;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  /** Right-click (or the context-menu key / Shift+F10 on a focused tab) entries. */
  contextActions?: (tabId: string) => TabStripAction[];
  ariaLabel: string;
  scrollLeftLabel: string;
  scrollRightLabel: string;
  /** Tooltip of a tab's close "x", e.g. "Close tab (Delete)". The "x" is pointer-only;
   * keyboard users press Delete on the tab, which `aria-keyshortcuts` announces. */
  closeTabLabel?: string;
}

interface MenuState {
  tabId: string;
  tabLabel: string;
  point: MenuPoint;
}

interface TabProps {
  tab: TabStripTab;
  active: boolean;
  /** Roving tabindex: the one tab Tab lands on. */
  focusable: boolean;
  closeTabLabel?: string;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onKeyboardClose: (id: string) => void;
  onContextMenu?: (event: MouseEvent<HTMLElement>) => void;
}

interface TabDividerProps {
  lit: boolean;
}

interface ScrollButtonProps {
  direction: "left" | "right";
  label: string;
  onClick: () => void;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function getTabTone(active: boolean) {
  return TAB_TONE[active ? "active" : "inactive"];
}

function getDividerState(index: number, tabs: TabStripTab[], activeId: string) {
  return index > 0 && tabs[index - 1]?.id !== activeId;
}

function getTabKey(tab: TabStripTab) {
  return tab.id;
}

/** The pointer, or under the tab when opened from the keyboard (no pointer position). */
function getContextMenuPoint(event: MouseEvent<HTMLElement>): MenuPoint {
  if (event.clientX !== 0 || event.clientY !== 0) {
    return { x: event.clientX, y: event.clientY };
  }

  const rect = event.currentTarget.getBoundingClientRect();
  return { x: rect.left, y: rect.bottom };
}

function getTabElements(strip: HTMLElement | null): HTMLElement[] {
  return strip ? Array.from(strip.querySelectorAll<HTMLElement>(TAB_SELECTOR)) : [];
}

/** `dataset` lookup, not a `[data-tab-id="..."]` selector: an id may hold quotes. */
function findTabElement(strip: HTMLElement | null, id: string): HTMLElement | undefined {
  return getTabElements(strip).find((element) => element.dataset.tabId === id);
}

/** Index of the tab an arrow/Home/End key moves focus to, or null for other keys. */
function getFocusTargetIndex(key: string, current: number, count: number): number | null {
  switch (key) {
    case "ArrowRight":
      return (current + 1) % count;
    case "ArrowLeft":
      return (current - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

function prefersReducedMotion(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

// -----------------------------------------------------------------------------
// Hooks
// -----------------------------------------------------------------------------

/** Tracks whether tabs are overflowing beyond either visible edge. */
function useScrollEdges(strip: RefObject<HTMLDivElement | null>, tabCount: number) {
  const [edges, setEdges] = useState({
    left: false,
    right: false,
  });

  useEffect(() => {
    const element = strip.current;

    if (!element) return;

    const measure = () => {
      const left = element.scrollLeft > SCROLL_THRESHOLD;
      const right =
        element.scrollLeft + element.clientWidth < element.scrollWidth - SCROLL_THRESHOLD;

      setEdges((previous) => {
        if (previous.left === left && previous.right === right) {
          return previous;
        }

        return { left, right };
      });
    };

    measure();

    element.addEventListener("scroll", measure);

    if (typeof ResizeObserver === "undefined") {
      return () => element.removeEventListener("scroll", measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(element);

    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [strip, tabCount]);

  return edges;
}

// -----------------------------------------------------------------------------
// Tab components
// -----------------------------------------------------------------------------

/**
 * One tab with its label, optional icon and close affordance.
 * Delete/Backspace closes the focused tab.
 */
function Tab({
  tab,
  active,
  focusable,
  closeTabLabel,
  onActivate,
  onClose,
  onKeyboardClose,
  onContextMenu,
}: TabProps) {
  const tone = getTabTone(active);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (ACTIVATE_KEYS.has(event.key)) {
      event.preventDefault();
      onActivate(tab.id);
      return;
    }

    if (CLOSE_KEYS.has(event.key)) {
      event.preventDefault();
      onKeyboardClose(tab.id);
    }
  };

  const handleClose = (event: MouseEvent) => {
    event.stopPropagation();
    onClose(tab.id);
  };

  // No autoscroll cursor on middle-press; the release (auxclick) closes the tab.
  const handleMouseDown = (event: MouseEvent) => {
    if (event.button === MIDDLE_BUTTON) event.preventDefault();
  };

  const handleAuxClick = (event: MouseEvent) => {
    if (event.button === MIDDLE_BUTTON) onClose(tab.id);
  };

  return (
    <Box
      role="tab"
      aria-selected={active}
      aria-keyshortcuts="Delete"
      tabIndex={focusable ? 0 : -1}
      title={tab.label}
      data-tab-id={tab.id}
      className={cn(TAB_STYLES.container, tone.box)}
      onClick={() => onActivate(tab.id)}
      onKeyDown={handleKeyDown}
      onContextMenu={onContextMenu}
      onMouseDown={handleMouseDown}
      onAuxClick={handleAuxClick}
    >
      <Box as="span" className={cn(TAB_STYLES.content, tone.text)}>
        {tab.icon && (
          <tab.icon
            size={TAB_ICON_SIZE}
            strokeWidth={TAB_ICON_STROKE_WIDTH}
            aria-hidden
            className={cn(TAB_STYLES.icon, tone.text)}
          />
        )}

        <Typography
          as="span"
          size="sm"
          tone="inherit"
          weight={active ? "medium" : "normal"}
          truncate
        >
          {tab.label}
        </Typography>
      </Box>

      {/* A tab's content is presentational (no focusable children), so the "x" is
          pointer-only; the keyboard uses Delete. */}
      <Box
        as="span"
        aria-hidden
        title={closeTabLabel}
        className={cn(
          TAB_STYLES.closeButton,
          tone.closeIcon,
          !active && "hidden group-focus-within:inline-flex group-hover:inline-flex",
        )}
        onClick={handleClose}
      >
        <X />
      </Box>
    </Box>
  );
}

/** Divider between adjacent tabs. */
function TabDivider({ lit }: TabDividerProps) {
  return (
    <Box aria-hidden className={TAB_STYLES.divider}>
      <Box className={cn(TAB_STYLES.dividerLine, lit && "bg-neutral-300")} />
    </Box>
  );
}

// -----------------------------------------------------------------------------
// Navigation components
// -----------------------------------------------------------------------------

function ScrollButton({ direction, label, onClick }: ScrollButtonProps) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;

  return (
    <Button
      variant="ghost"
      iconOnly
      icon={<Icon />}
      aria-label={label}
      className={SCROLL_BUTTON_CLASS}
      onClick={onClick}
    />
  );
}

// -----------------------------------------------------------------------------
// Main component
// -----------------------------------------------------------------------------

/** Browser-style tabs with scrolling, context actions and middle-click closing. */
export function TabStrip({
  tabs,
  activeId,
  onActivate,
  onClose,
  contextActions,
  ariaLabel,
  scrollLeftLabel,
  scrollRightLabel,
  closeTabLabel,
}: TabStripProps) {
  const strip = useRef<HTMLDivElement>(null);

  const [menu, setMenu] = useState<MenuState | null>(null);

  const edges = useScrollEdges(strip, tabs.length);

  const menuActions = menu && contextActions ? contextActions(menu.tabId) : [];

  // Roving tabindex lands on the active tab, or the first one if none is active.
  const hasActiveTab = tabs.some((tab) => tab.id === activeId);
  const focusableId = hasActiveTab ? activeId : tabs[0]?.id;

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    findTabElement(strip.current, activeId)?.scrollIntoView({
      inline: "nearest",
      block: "nearest",
    });
  }, [activeId, tabs.length]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  const handleScroll = (direction: "left" | "right") => {
    const offset = direction === "left" ? -SCROLL_STEP : SCROLL_STEP;

    strip.current?.scrollBy({
      left: offset,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const handleTablistKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const elements = getTabElements(strip.current);
    const current = elements.indexOf(event.target as HTMLElement);
    if (current < 0) return;

    const target = getFocusTargetIndex(event.key, current, elements.length);
    if (target === null) return;

    event.preventDefault();
    elements[target]?.focus();
  };

  // The focused tab disappears: hand focus to its neighbour before closing it.
  const handleKeyboardClose = (id: string) => {
    const index = tabs.findIndex((tab) => tab.id === id);
    const neighbour = tabs[index + 1] ?? tabs[index - 1];
    if (neighbour) findTabElement(strip.current, neighbour.id)?.focus();
    onClose(id);
  };

  const handleContextMenu = (event: MouseEvent<HTMLElement>, tab: TabStripTab) => {
    if (!contextActions) return;

    event.preventDefault();
    setMenu({ tabId: tab.id, tabLabel: tab.label, point: getContextMenuPoint(event) });
  };

  const handleCloseMenu = () => {
    setMenu(null);
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <Box className="flex h-full min-w-0 flex-1 items-center">
      {edges.left && (
        <ScrollButton
          direction="left"
          label={scrollLeftLabel}
          onClick={() => handleScroll("left")}
        />
      )}

      <Box
        ref={strip}
        role="tablist"
        aria-label={ariaLabel}
        aria-orientation="horizontal"
        className="flex h-full min-w-0 items-center overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onKeyDown={handleTablistKeyDown}
      >
        {tabs.map((tab, index) => {
          const active = tab.id === activeId;

          const dividerLit = !active && getDividerState(index, tabs, activeId);

          return (
            <Fragment key={getTabKey(tab)}>
              {index > 0 && <TabDivider lit={dividerLit} />}

              <Tab
                tab={tab}
                active={active}
                focusable={tab.id === focusableId}
                closeTabLabel={closeTabLabel}
                onActivate={onActivate}
                onClose={onClose}
                onKeyboardClose={handleKeyboardClose}
                onContextMenu={
                  contextActions ? (event) => handleContextMenu(event, tab) : undefined
                }
              />
            </Fragment>
          );
        })}
      </Box>

      {edges.right && (
        <ScrollButton
          direction="right"
          label={scrollRightLabel}
          onClick={() => handleScroll("right")}
        />
      )}

      <Menu
        open={menu !== null && menuActions.length > 0}
        onClose={handleCloseMenu}
        point={menu?.point ?? ORIGIN}
        ariaLabel={menu?.tabLabel ?? ""}
        minWidth={CONTEXT_MENU_MIN_WIDTH}
      >
        {menuActions.map((action) => (
          <MenuItem key={action.label} onSelect={action.onSelect}>
            {action.label}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
