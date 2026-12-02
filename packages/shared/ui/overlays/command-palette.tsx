"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type React from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "../utils/cn";
import { CONTROL_SIZE } from "../utils/control-size";
import { PanelSearchField } from "./panel-search-field";
import { Typography } from "../atoms/typography";
import { useFocusTrap } from "../../hooks/useFocusTrap";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). First real
// consumer: SidebarSearch (the sidebar's quick-search trigger). Every visible string
// (including aria-labels - screen-reader users see them too) is a required prop with
// no English default, matching AppHeaderProps/ShellSidebarProps's own convention -
// see .claude/rules/general.md #3.

export interface CommandPaletteItem {
  id: string;
  label: string;
  /** A second, muted line (where the entry belongs). */
  caption?: string;
  icon?: ReactNode;
  /** Heading the entry is listed under. */
  group: string;
  /** Extra words that match the entry without being shown. */
  keywords?: string;
}

export interface CommandPaletteLabels {
  dialogLabel: string;
  searchLabel: string;
  resultsLabel: string;
  placeholder: string;
  emptyMessage: string;
  escapeHint: string;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: CommandPaletteItem[];
  onSelect: (item: CommandPaletteItem) => void;
  labels: CommandPaletteLabels;
}

function matches(item: CommandPaletteItem, query: string): boolean {
  if (!query) return true;
  const text =
    `${item.label} ${item.caption ?? ""} ${item.group} ${item.keywords ?? ""}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

/**
 * A search box over a list of destinations, opened above the page. Typing filters;
 * arrow keys move; Enter opens the highlighted entry; Escape or a press outside closes.
 */
export function CommandPalette({ open, onClose, items, onSelect, labels }: CommandPaletteProps) {
  if (!open) return null;
  return createPortal(
    <CommandPalettePanel onClose={onClose} items={items} onSelect={onSelect} labels={labels} />,
    document.body,
  );
}

/** Mounted only while open, so the query and the highlight start fresh every time. */
function CommandPalettePanel({
  onClose,
  items,
  onSelect,
  labels,
}: Omit<CommandPaletteProps, "open">) {
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  // aria-modal="true" below is a promise that everything outside is inert - this is
  // what actually keeps Tab from reaching the page behind the backdrop.
  useFocusTrap(dialogRef, true);

  const visible = useMemo(
    () => items.filter((item) => matches(item, query.trim())),
    [items, query],
  );
  const groups = useMemo(() => {
    const byGroup = new Map<string, CommandPaletteItem[]>();
    for (const item of visible) byGroup.set(item.group, [...(byGroup.get(item.group) ?? []), item]);
    return [...byGroup.entries()];
  }, [visible]);
  const active = Math.min(highlight, Math.max(visible.length - 1, 0));

  useEffect(() => {
    inputRef.current?.focus();
    // Compensate for the scrollbar's own width disappearing when overflow is hidden
    // below - without this, a page with a visible vertical scrollbar visibly shifts
    // its content right by that width for as long as the palette is open.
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
  }, []);

  const choose = (item: CommandPaletteItem | undefined) => {
    if (!item) return;
    onSelect(item);
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlight((active + 1) % Math.max(visible.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlight((active - 1 + visible.length) % Math.max(visible.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(visible[active]);
    }
  };

  let position = -1;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-start justify-center px-md pt-[12vh]"
      onKeyDown={onKeyDown}
    >
      <div
        className="motion-drawer-backdrop absolute inset-0 bg-neutral-900/20"
        aria-hidden
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.dialogLabel}
        className="motion-switcher-pop relative flex max-h-[min(32rem,70vh)] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-neutral-200 bg-surface-card shadow-xl"
      >
        <PanelSearchField
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlight(0);
          }}
          placeholder={labels.placeholder}
          aria-label={labels.searchLabel}
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={visible[active] ? `${listId}-${visible[active].id}` : undefined}
          shortcut={[labels.escapeHint]}
          className="border-neutral-200 px-4 py-3"
        />
        <div
          id={listId}
          role="listbox"
          aria-label={labels.resultsLabel}
          className="min-h-0 flex-1 overflow-y-auto p-1.5"
        >
          {visible.length === 0 ? (
            <Typography variant="small" tone="muted" className="px-3 py-6 text-center">
              {labels.emptyMessage}
            </Typography>
          ) : (
            groups.map(([group, groupItems]) => (
              <div key={group} role="group" aria-label={group} className="pb-1">
                <Typography as="span" size="xs" tone="muted" className="block px-3 pb-1 pt-2">
                  {group}
                </Typography>
                {groupItems.map((item) => {
                  position += 1;
                  const index = position;
                  const selected = index === active;
                  return (
                    <div
                      key={item.id}
                      id={`${listId}-${item.id}`}
                      role="option"
                      aria-selected={selected}
                      onMouseMove={() => setHighlight(index)}
                      onClick={() => choose(item)}
                      className={cn(
                        "flex cursor-pointer items-center gap-2.5 rounded-md px-3 py-2",
                        selected && "bg-neutral-100",
                      )}
                    >
                      {item.icon ? (
                        <span
                          className="shrink-0 text-neutral-600 [&_svg]:size-3.5 [&_svg]:stroke-[1.75]"
                          aria-hidden
                        >
                          {item.icon}
                        </span>
                      ) : null}
                      <span className="flex min-w-0 flex-1 flex-col">
                        <Typography as="span" variant="small" weight="medium" truncate>
                          {item.label}
                        </Typography>
                        {item.caption ? (
                          <Typography as="span" size="xs" tone="muted" truncate>
                            {item.caption}
                          </Typography>
                        ) : null}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export interface CommandPaletteTriggerLabels {
  triggerLabel: string;
  placeholder: string;
}

interface CommandPaletteTriggerProps {
  onOpen: () => void;
  labels: CommandPaletteTriggerLabels;
  /** Icon-rail mode: only the magnifier. */
  collapsed?: boolean;
  /** Shown at the right, such as "Ctrl K"; already worded for the current platform/locale. */
  shortcut?: string;
}

/** The search field look-alike that opens the palette. */
export function CommandPaletteTrigger({
  onOpen,
  labels,
  collapsed = false,
  shortcut,
}: CommandPaletteTriggerProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      // Only collapsed (icon-only, no visible text) needs an aria-label override -
      // expanded already shows the placeholder (and the shortcut hint) as real
      // content, which axe's label-content-name-mismatch rule requires an aria-label
      // to fully include; omitting it there lets the accessible name come from that
      // visible content directly, so it can never drift out of sync with it.
      aria-label={collapsed ? labels.triggerLabel : undefined}
      title={collapsed ? labels.triggerLabel : undefined}
      className={cn(
        "flex items-center text-neutral-500 motion-colors hover:text-neutral-700",
        collapsed
          ? "mx-auto h-8 w-8 justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
          : cn(
              "ui-control ui-control-shadow w-full gap-2 text-left",
              CONTROL_SIZE.sm.height,
              CONTROL_SIZE.sm.paddingX,
            ),
      )}
    >
      <Search
        size={collapsed ? 15 : 14}
        className={cn("shrink-0 stroke-[1.5]", collapsed ? "text-neutral-400" : "text-neutral-500")}
        aria-hidden
      />
      {collapsed ? null : (
        <>
          <Typography as="span" variant="small" tone="muted" truncate className="min-w-0 flex-1">
            {labels.placeholder}
          </Typography>
          {shortcut ? (
            <Typography as="span" size="xs" tone="muted" className="shrink-0">
              {shortcut}
            </Typography>
          ) : null}
        </>
      )}
    </button>
  );
}
