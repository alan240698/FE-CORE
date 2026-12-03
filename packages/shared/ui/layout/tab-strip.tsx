"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, RefObject } from "react";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const SCROLL_STEP = 200;
const SCROLL_THRESHOLD = 1;

const TAB_STYLES = {
  container:
    "group flex h-8 w-[180px] min-w-[44px] shrink cursor-pointer items-center self-center rounded-full border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
  content: "flex h-8 min-w-0 flex-1 items-center gap-1.5 px-2",
  icon: "shrink-0",
  closeButton:
    "mr-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full [&>svg]:size-3.5",
  closeIcon: "shrink-0",
  divider: "mx-0.5 flex h-8 shrink-0 items-center self-center",
  dividerLine: "h-4 w-px",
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

const SCROLL_BUTTON_CLASS = "shrink-0 text-neutral-500";

const CONTEXT_MENU_STYLES = {
  backdrop: "fixed inset-0 z-40",
  container:
    "fixed z-50 flex w-52 flex-col rounded-md border border-neutral-200 bg-surface-card p-1 shadow-md",
  action: "h-7 justify-start px-2 font-normal",
} as const;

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
  contextActions?: (tabId: string) => TabStripAction[];
  ariaLabel: string;
  scrollLeftLabel: string;
  scrollRightLabel: string;
}

interface MenuState {
  tabId: string;
  x: number;
  y: number;
}

interface TabProps {
  tab: TabStripTab;
  active: boolean;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onContextMenu?: (event: MouseEvent) => void;
}

interface TabDividerProps {
  lit: boolean;
}

interface TabContextMenuProps {
  menu: MenuState;
  actions: TabStripAction[];
  onClose: () => void;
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

function getTabContextMenuState(event: MouseEvent, tabId: string): MenuState {
  return {
    tabId,
    x: event.clientX,
    y: event.clientY,
  };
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
function Tab({ tab, active, onActivate, onClose, onContextMenu }: TabProps) {
  const tone = getTabTone(active);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate(tab.id);
      return;
    }

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      onClose(tab.id);
    }
  };

  const handleClose = (event: MouseEvent) => {
    event.stopPropagation();
    onClose(tab.id);
  };

  const handleMouseDown = (event: MouseEvent) => {
    if (event.button === 1) {
      event.preventDefault();
    }
  };

  const handleAuxClick = (event: MouseEvent) => {
    if (event.button === 1) {
      onClose(tab.id);
    }
  };

  return (
    <Box
      role="tab"
      aria-selected={active}
      tabIndex={0}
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
            size={14}
            strokeWidth={1.75}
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

      <Box
        as="span"
        aria-hidden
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
// Context menu
// -----------------------------------------------------------------------------

/** Right-click menu positioned at the pointer. */
function TabContextMenu({ menu, actions, onClose }: TabContextMenuProps) {
  const handleBackdropContextMenu = (event: MouseEvent) => {
    event.preventDefault();
    onClose();
  };

  return (
    <>
      <Box
        className={CONTEXT_MENU_STYLES.backdrop}
        onClick={onClose}
        onContextMenu={handleBackdropContextMenu}
      />

      <Box
        role="menu"
        className={CONTEXT_MENU_STYLES.container}
        style={{
          left: menu.x,
          top: menu.y,
        }}
      >
        {actions.map((action) => (
          <Button
            key={action.label}
            variant="ghost"
            role="menuitem"
            className={CONTEXT_MENU_STYLES.action}
            onClick={() => {
              action.onSelect();
              onClose();
            }}
          >
            {action.label}
          </Button>
        ))}
      </Box>
    </>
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
}: TabStripProps) {
  const strip = useRef<HTMLDivElement>(null);

  const [menu, setMenu] = useState<MenuState | null>(null);

  const edges = useScrollEdges(strip, tabs.length);

  const menuActions = menu && contextActions ? contextActions(menu.tabId) : [];

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    strip.current?.querySelector(`[data-tab-id="${activeId}"]`)?.scrollIntoView({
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
      behavior: "smooth",
    });
  };

  const handleContextMenu = (event: MouseEvent, tabId: string) => {
    if (!contextActions) return;

    event.preventDefault();
    setMenu(getTabContextMenuState(event, tabId));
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
        className="flex h-full min-w-0 items-center overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                onActivate={onActivate}
                onClose={onClose}
                onContextMenu={
                  contextActions ? (event) => handleContextMenu(event, tab.id) : undefined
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

      {menu && menuActions.length > 0 && (
        <TabContextMenu menu={menu} actions={menuActions} onClose={handleCloseMenu} />
      )}
    </Box>
  );
}
