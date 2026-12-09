"use client";

import { Search } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { createPortal } from "react-dom";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";
import { CONTROL_SIZE } from "../utils/control-size";
import { uiControl, uiControlShadow, uiOverlayPanel, uiScrimBackdrop } from "../utils/ui-surface";
import { getNextListIndex } from "./list-navigation";
import { PanelSearchField } from "./panel-search-field";
import { foldSearchText, includesEveryWord, toSearchWords } from "./search-text";
import { useModalDialog } from "./use-modal-dialog";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const TRIGGER_ICON_SIZE = 14;
const COLLAPSED_TRIGGER_ICON_SIZE = 15;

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
  /** Shown and announced when nothing matches. */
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

interface ResultGroup {
  name: string;
  entries: { item: CommandPaletteItem; index: number }[];
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

// Folded once per item object, not on every keystroke.
const foldedTextByItem = new WeakMap<CommandPaletteItem, string>();

function getFoldedText(item: CommandPaletteItem): string {
  let text = foldedTextByItem.get(item);

  if (text === undefined) {
    text = foldSearchText(
      [item.label, item.caption ?? "", item.group, item.keywords ?? ""].join(" "),
    );
    foldedTextByItem.set(item, text);
  }

  return text;
}

/**
 * Matching items grouped by their group, groups in order of first appearance. `visible`
 * and each entry's `index` follow the display order, so arrows move down the screen.
 */
function searchCommandItems(items: readonly CommandPaletteItem[], query: string) {
  const words = toSearchWords(query);
  const groups: ResultGroup[] = [];
  const groupByName = new Map<string, ResultGroup>();

  for (const item of items) {
    if (words.length > 0 && !includesEveryWord(getFoldedText(item), words)) continue;

    let group = groupByName.get(item.group);

    if (!group) {
      group = { name: item.group, entries: [] };
      groupByName.set(item.group, group);
      groups.push(group);
    }

    group.entries.push({ item, index: -1 });
  }

  const visible: CommandPaletteItem[] = [];

  for (const group of groups) {
    for (const entry of group.entries) {
      entry.index = visible.length;
      visible.push(entry.item);
    }
  }

  return { visible, groups };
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

  const baseId = useId();
  const listId = `${baseId}-list`;
  // Index-based: an item id may hold characters that are not valid in an IDREF.
  const optionId = (index: number) => `${baseId}-option-${index}`;

  useModalDialog(dialogRef, { initialFocusRef: inputRef });

  const { visible, groups } = searchCommandItems(items, query);

  // Clamped during render, not in an effect: `highlight` may point past the end, but
  // only `active` is read, so this avoids an extra render per narrowing keystroke.
  const active = Math.min(highlight, Math.max(visible.length - 1, 0));
  const hasResults = visible.length > 0;

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  const choose = (item: CommandPaletteItem | undefined) => {
    if (!item) return;

    onSelect(item);
    onClose();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      // Marked handled: an enclosing drawer must not close on the same press.
      event.preventDefault();
      onClose();
      return;
    }

    // Keys confirming an IME composition (Vietnamese Telex/VNI) are not commands.
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter") {
      event.preventDefault();
      choose(visible[active]);
      return;
    }

    // Home/End stay with the text field (caret), as in an editable combobox.
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    event.preventDefault();

    const next = getNextListIndex(event.key, active, visible.length);
    if (next === null) return;

    setHighlight(next);
    document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div
      className="fixed inset-0 z-[300] flex items-start justify-center px-md pt-[12vh]"
      onKeyDown={handleKeyDown}
    >
      <div className={cn("absolute", uiScrimBackdrop)} aria-hidden="true" onClick={onClose} />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.dialogLabel}
        tabIndex={-1}
        className={cn(
          uiOverlayPanel,
          "motion-switcher-pop relative flex max-h-[min(32rem,70vh)] w-full max-w-128 flex-col overflow-hidden rounded-lg border focus:outline-none",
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
          aria-autocomplete="list"
          aria-expanded={hasResults}
          aria-controls={listId}
          aria-activedescendant={hasResults ? optionId(active) : undefined}
          shortcut={[labels.escapeHint]}
          className="border-neutral-200 px-4 py-3"
        />

        <div
          id={listId}
          role="listbox"
          aria-label={labels.resultsLabel}
          hidden={!hasResults}
          className="min-h-0 flex-1 overflow-y-auto p-1.5"
        >
          {groups.map((group, groupIndex) => {
            const headingId = `${baseId}-group-${groupIndex}`;

            return (
              <div key={group.name} role="group" aria-labelledby={headingId} className="pb-1">
                <Typography
                  as="span"
                  id={headingId}
                  size="xs"
                  tone="muted"
                  truncate
                  className="block px-3 pb-1 pt-2"
                >
                  {group.name}
                </Typography>

                {group.entries.map(({ item, index }) => {
                  const selected = index === active;

                  return (
                    <div
                      key={item.id}
                      id={optionId(index)}
                      role="option"
                      aria-selected={selected}
                      onMouseMove={() => setHighlight(index)}
                      // Keeps focus (and the caret) in the search field.
                      onMouseDown={(event) => event.preventDefault()}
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
            );
          })}
        </div>

        {/* Always mounted: a live region only announces changes made after it exists. */}
        <div role="status">
          {hasResults ? null : (
            <Typography variant="small" tone="muted" className="px-3 py-6 text-center">
              {labels.emptyMessage}
            </Typography>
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
      aria-haspopup="dialog"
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
        size={collapsed ? COLLAPSED_TRIGGER_ICON_SIZE : TRIGGER_ICON_SIZE}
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
