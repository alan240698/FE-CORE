"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";
import { CONTROL_SIZE } from "../utils/control-size";
import { uiControl, uiControlShadow, uiOverlayPanel } from "../utils/ui-surface";
import { PanelSearchField } from "./panel-search-field";
import { useFocusTrap } from "../../hooks/useFocusTrap";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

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

// -----------------------------------------------------------------------------
// Search
// -----------------------------------------------------------------------------

function matches(item: CommandPaletteItem, query: string): boolean {
  if (!query) return true;

  const text = [item.label, item.caption ?? "", item.group, item.keywords ?? ""]
    .join(" ")
    .toLowerCase();

  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => text.includes(word));
}

// -----------------------------------------------------------------------------
// CommandPalette
// -----------------------------------------------------------------------------

export function CommandPalette({ open, onClose, items, onSelect, labels }: CommandPaletteProps) {
  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <CommandPalettePanel onClose={onClose} items={items} onSelect={onSelect} labels={labels} />,
    document.body,
  );
}

// -----------------------------------------------------------------------------
// CommandPalettePanel
// -----------------------------------------------------------------------------

/** Mounted only while open, so query and highlight start fresh each time. */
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
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const listId = useId();

  // ---------------------------------------------------------------------------
  // Focus management
  // ---------------------------------------------------------------------------

  useFocusTrap(dialogRef, true);

  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    inputRef.current?.focus();

    return () => {
      const previousFocus = previousFocusRef.current;
      previousFocusRef.current = null;

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Scroll lock
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const body = document.body;

    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    const currentPaddingRight = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

    body.style.overflow = "hidden";

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
    }

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Search results
  // ---------------------------------------------------------------------------

  const visible = useMemo(
    () => items.filter((item) => matches(item, query.trim())),
    [items, query],
  );

  const groups = useMemo(() => {
    const byGroup = new Map<string, CommandPaletteItem[]>();

    for (const item of visible) {
      const groupItems = byGroup.get(item.group);

      if (groupItems) {
        groupItems.push(item);
      } else {
        byGroup.set(item.group, [item]);
      }
    }

    return [...byGroup.entries()];
  }, [visible]);

  // Clamped during render, not in an effect - `highlight` itself is free to point past
  // the end for a tick (e.g. right after a keystroke narrows `visible`); `active` is
  // the one value anything ever reads (render output, Enter-to-select below), so
  // there's nothing left for an effect to correct a render behind. Re-deriving it here
  // instead of chasing it with `setHighlight` in an effect skips a whole extra
  // re-render on every keystroke that shrinks the result list.
  const active = Math.min(highlight, Math.max(visible.length - 1, 0));

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  const choose = (item: CommandPaletteItem | undefined) => {
    if (!item) return;

    onSelect(item);
    onClose();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    switch (event.key) {
      case "Escape":
        event.preventDefault();
        onClose();
        break;

      case "ArrowDown":
        event.preventDefault();

        setHighlight((current) => (current + 1) % Math.max(visible.length, 1));
        break;

      case "ArrowUp":
        event.preventDefault();

        setHighlight(
          (current) => (current - 1 + Math.max(visible.length, 1)) % Math.max(visible.length, 1),
        );
        break;

      case "Enter":
        event.preventDefault();
        choose(visible[active]);
        break;

      default:
        break;
    }
  };

  // ---------------------------------------------------------------------------
  // Render data
  // ---------------------------------------------------------------------------

  const groupedItems = useMemo(() => {
    let index = 0;

    return groups.map(([group, groupItems]) => ({
      group,
      items: groupItems.map((item) => ({
        item,
        index: index++,
      })),
    }));
  }, [groups]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div
      className="fixed inset-0 z-[300] flex items-start justify-center px-md pt-[12vh]"
      onKeyDown={handleKeyDown}
    >
      <div
        className="motion-drawer-backdrop absolute inset-0 bg-neutral-900/20"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.dialogLabel}
        tabIndex={-1}
        className={cn(
          uiOverlayPanel,
          "motion-switcher-pop relative flex max-h-[min(32rem,70vh)] w-full max-w-lg flex-col overflow-hidden rounded-lg border",
        )}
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
          aria-expanded={true}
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
            groupedItems.map(({ group, items: groupItems }) => (
              <div key={group} role="group" aria-label={group} className="pb-1">
                <Typography as="span" size="xs" tone="muted" className="block px-3 pb-1 pt-2">
                  {group}
                </Typography>

                {groupItems.map(({ item, index }) => {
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
                          aria-hidden="true"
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

// -----------------------------------------------------------------------------
// CommandPaletteTrigger
// -----------------------------------------------------------------------------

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
      aria-label={collapsed ? labels.triggerLabel : undefined}
      title={collapsed ? labels.triggerLabel : undefined}
      className={cn(
        "flex items-center text-neutral-500 motion-colors hover:text-neutral-700",
        collapsed
          ? "mx-auto h-8 w-8 justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
          : cn(
              uiControl,
              uiControlShadow,
              "w-full gap-2 text-left",
              CONTROL_SIZE.sm.height,
              CONTROL_SIZE.sm.paddingX,
            ),
      )}
    >
      <Search
        size={collapsed ? 15 : 14}
        className={cn("shrink-0 stroke-[1.5]", collapsed ? "text-neutral-400" : "text-neutral-500")}
        aria-hidden="true"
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
