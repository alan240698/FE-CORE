"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import type { MouseEvent, RefObject } from "react";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { cn } from "../utils/cn";
import { Typography } from "../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). Every visible
// string is a required prop, no English default (.claude/rules/general.md #3). One
// tab, the divider between two tabs, and the right-click menu are each their own
// module-scope component (stable references, not recreated every render) instead of
// one large closure built inline on every `TabStrip` render
// (.claude/rules/components-and-hooks.md #12).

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
  /** The right-click menu of a tab; no menu opens when it is absent or returns nothing. */
  contextActions?: (tabId: string) => TabStripAction[];
  ariaLabel: string;
  scrollLeftLabel: string;
  scrollRightLabel: string;
  /** Accessible label of a tab's close button, given its label. */
  closeTabLabel: (tabLabel: string) => string;
}

interface MenuState {
  tabId: string;
  x: number;
  y: number;
}

/** Whether the strip has tabs scrolled out of sight on either side (only when they no longer fit even at their narrowest). */
function useScrollEdges(strip: RefObject<HTMLDivElement | null>, tabCount: number) {
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    const measure = () => {
      const left = el.scrollLeft > 1;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [strip, tabCount]);
  return edges;
}

type TabTone = "active" | "inactive";

interface TabToneClasses {
  /** The tab's own pill (background/border/shadow). */
  box: string;
  /** Shared by the label and the icon - they're always the same colour. */
  text: string;
  closeIcon: string;
}

/** A clean lookup keyed by whether the tab is active, instead of 4 separate
 * `active ? … : …` ternaries scattered through the tab's markup
 * (.claude/rules/components-and-hooks.md #11). */
const TAB_TONE: Record<TabTone, TabToneClasses> = {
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
};

interface TabProps {
  tab: TabStripTab;
  active: boolean;
  onActivate: (id: string) => void;
  onClose: (id: string) => void;
  onContextMenu?: (event: MouseEvent) => void;
  closeTabLabel: (tabLabel: string) => string;
}

/** One tab: its pill, label, optional icon, and close button (shown on hover/focus, or always when active). */
function Tab({ tab, active, onActivate, onClose, onContextMenu, closeTabLabel }: TabProps) {
  const tone = TAB_TONE[active ? "active" : "inactive"];
  return (
    <Box
      data-tab-id={tab.id}
      className={cn(
        "group flex h-8 w-[180px] min-w-[44px] shrink items-center self-center rounded-full border",
        tone.box,
      )}
      onContextMenu={onContextMenu}
      onMouseDown={(e: MouseEvent) => e.button === 1 && e.preventDefault()}
      onAuxClick={(e: MouseEvent) => e.button === 1 && onClose(tab.id)}
    >
      <Button
        variant="ghost"
        role="tab"
        aria-selected={active}
        title={tab.label}
        className={cn(
          "h-8 min-w-0 flex-1 justify-start gap-1.5 px-2 font-normal no-underline hover:bg-transparent",
          tone.text,
        )}
        onClick={() => onActivate(tab.id)}
      >
        {tab.icon ? (
          <tab.icon
            size={14}
            strokeWidth={1.75}
            aria-hidden
            className={cn("shrink-0", tone.text)}
          />
        ) : null}
        <Typography
          as="span"
          size="sm"
          tone="inherit"
          weight={active ? "medium" : "normal"}
          truncate
        >
          {tab.label}
        </Typography>
      </Button>
      <Button
        variant="ghost"
        iconOnly
        icon={<X />}
        aria-label={closeTabLabel(tab.label)}
        className={cn(
          "mr-1 h-5 w-5 shrink-0 hover:bg-transparent",
          tone.closeIcon,
          !active && "hidden group-focus-within:inline-flex group-hover:inline-flex",
        )}
        onClick={() => onClose(tab.id)}
      />
    </Box>
  );
}

/** As tall as a tab and on the same baseline; lit only between two neighbours that are both inactive (like Chrome). */
function TabDivider({ lit }: { lit: boolean }) {
  return (
    <Box aria-hidden className="mx-0.5 flex h-8 shrink-0 items-center self-center">
      <Box className={cn("h-4 w-px", lit && "bg-neutral-300")} />
    </Box>
  );
}

interface TabContextMenuProps {
  menu: MenuState;
  actions: TabStripAction[];
  onClose: () => void;
}

/** The right-click menu: a full-screen click-catcher behind a small action list at the pointer. */
function TabContextMenu({ menu, actions, onClose }: TabContextMenuProps) {
  return (
    <>
      <Box
        className="fixed inset-0 z-40"
        onClick={onClose}
        onContextMenu={(e: MouseEvent) => {
          e.preventDefault();
          onClose();
        }}
      />
      <Box
        role="menu"
        className="fixed z-50 flex w-52 flex-col rounded-md border border-neutral-200 bg-surface-card p-1 shadow-md"
        style={{ left: menu.x, top: menu.y }}
      >
        {actions.map((action) => (
          <Button
            key={action.label}
            variant="ghost"
            role="menuitem"
            className="h-7 justify-start px-2 font-normal"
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

/** Browser-style tabs. Right click opens the tab's actions, middle click closes it. */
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

  useEffect(() => {
    strip.current
      ?.querySelector(`[data-tab-id="${activeId}"]`)
      ?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [activeId, tabs.length]);

  const scrollBy = (dx: number) => strip.current?.scrollBy({ left: dx, behavior: "smooth" });
  const menuActions = menu && contextActions ? contextActions(menu.tabId) : [];

  return (
    <Box className="flex h-full min-w-0 flex-1 items-center">
      {edges.left ? (
        <Button
          variant="ghost"
          iconOnly
          icon={<ChevronLeft />}
          aria-label={scrollLeftLabel}
          className="shrink-0 text-neutral-500"
          onClick={() => scrollBy(-200)}
        />
      ) : null}
      <Box
        ref={strip}
        role="tablist"
        aria-label={ariaLabel}
        className="flex h-full min-w-0 items-center overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {tabs.map((tab, i) => {
          const active = tab.id === activeId;
          const dividerLit = i > 0 && !active && tabs[i - 1]?.id !== activeId;
          return (
            <Fragment key={tab.id}>
              {i > 0 ? <TabDivider lit={dividerLit} /> : null}
              <Tab
                tab={tab}
                active={active}
                onActivate={onActivate}
                onClose={onClose}
                closeTabLabel={closeTabLabel}
                onContextMenu={
                  contextActions
                    ? (e) => {
                        e.preventDefault();
                        setMenu({ tabId: tab.id, x: e.clientX, y: e.clientY });
                      }
                    : undefined
                }
              />
            </Fragment>
          );
        })}
      </Box>
      {edges.right ? (
        <Button
          variant="ghost"
          iconOnly
          icon={<ChevronRight />}
          aria-label={scrollRightLabel}
          className="shrink-0 text-neutral-500"
          onClick={() => scrollBy(200)}
        />
      ) : null}

      {menu && menuActions.length > 0 ? (
        <TabContextMenu menu={menu} actions={menuActions} onClose={() => setMenu(null)} />
      ) : null}
    </Box>
  );
}
