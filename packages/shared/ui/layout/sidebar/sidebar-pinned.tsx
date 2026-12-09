"use client";

import { Check, ChevronDown, ChevronUp, Pencil, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { renderShellSidebarIcon, ShellSidebar } from "./shell-sidebar";
import type { ShellSidebarItem } from "./shell-sidebar";
import { uiMutedIcon } from "../../utils/ui-surface";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const PINNED_STYLES = {
  sectionHeader: "mb-1 flex items-center gap-1 px-2",
  editButton: "h-5 w-5 rounded-md text-neutral-400 hover:text-neutral-700",
  emptyMessage: "px-2 py-1",
  editList: "flex flex-col gap-0.5",
  editRow: "flex items-center gap-1 rounded-md px-2 py-1",
  editRowIcon: uiMutedIcon,
  editRowContent: "flex min-w-0 flex-1 flex-col pl-1.5",
  actionButton: "h-6 w-6 rounded-md text-neutral-500",
} as const;

const EDIT_ICON_SIZE = 15;
const EDIT_ICON_STROKE_WIDTH = 1.75;

const MOVE_UP = -1 as const;
const MOVE_DOWN = 1 as const;

type PinAction = "up" | "down" | "unpin";

/** After a move the pressed button may be disabled (top/bottom row); focus goes to the other one. */
const FOCUS_FALLBACK: Record<PinAction, PinAction> = {
  up: "down",
  down: "up",
  unpin: "unpin",
};

const EDIT_ACTIONS = {
  edit: { icon: Pencil },
  done: { icon: Check },
} as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface SidebarPinGroup {
  id: string;
  label: string;
  icon?: LucideIcon;
}

export interface SidebarPinnedItem {
  id: string;
  label: string;
  /** A muted second line in edit mode, such as the page a record belongs to. */
  caption?: string;
  icon?: LucideIcon;
  active?: boolean;
  /** Pins that share a group are shown under it. */
  group?: SidebarPinGroup;
  onSelect: () => void;
}

export interface SidebarPinnedLabels {
  heading: string;
  emptyMessage: string;
  sectionAriaLabel: string;
  editLabel: string;
  doneEditingLabel: string;
  moveUpLabel: (itemLabel: string) => string;
  moveDownLabel: (itemLabel: string) => string;
  unpinLabel: (itemLabel: string) => string;
}

export interface SidebarPinnedProps {
  items: SidebarPinnedItem[];
  /** Moves a pin up (-1) or down (1). Without it and `onUnpin`, there is no Edit button. */
  onMove?: (id: string, by: -1 | 1) => void;
  onUnpin?: (id: string) => void;
  labels: SidebarPinnedLabels;
}

interface PendingFocus {
  id: string;
  action: PinAction;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function findActionButton(
  list: HTMLElement | null,
  id: string,
  action: PinAction,
): HTMLButtonElement | undefined {
  const row = Array.from(list?.children ?? []).find(
    (element) => element instanceof HTMLElement && element.dataset.pinId === id,
  );
  const button = row?.querySelector<HTMLButtonElement>(`[data-pin-action="${action}"]`);
  return button && !button.disabled ? button : undefined;
}

function renderEditRowIcon(Icon: LucideIcon | undefined) {
  if (!Icon) return null;

  return (
    <Icon
      size={EDIT_ICON_SIZE}
      strokeWidth={EDIT_ICON_STROKE_WIDTH}
      aria-hidden
      className={PINNED_STYLES.editRowIcon}
    />
  );
}

/** Groups pins while preserving their original order. */
function toSidebarItems(items: SidebarPinnedItem[]): ShellSidebarItem[] {
  const rows: ShellSidebarItem[] = [];
  const groups = new Map<string, ShellSidebarItem>();

  for (const item of items) {
    const row: ShellSidebarItem = {
      id: item.id,
      label: item.label,
      icon: renderShellSidebarIcon(item.icon),
      active: item.active,
      onSelect: item.onSelect,
    };

    if (!item.group) {
      rows.push(row);
      continue;
    }

    const existingGroup = groups.get(item.group.id);

    if (existingGroup) {
      existingGroup.children = [...(existingGroup.children ?? []), row];
      continue;
    }

    const groupRow: ShellSidebarItem = {
      id: item.group.id,
      label: item.group.label,
      icon: renderShellSidebarIcon(item.group.icon),
      defaultOpen: true,
      children: [row],
    };

    groups.set(item.group.id, groupRow);
    rows.push(groupRow);
  }

  return rows;
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/** The pinned pages with their own heading; the Edit button lets a pin be moved or removed.
 * The Edit/Done button changes its name instead of using `aria-pressed` (APG: never both). */
export function SidebarPinned({ items, onMove, onUnpin, labels }: SidebarPinnedProps) {
  const [editing, setEditing] = useState(false);
  const editListRef = useRef<HTMLUListElement>(null);
  // Where focus goes once the list re-renders: the pressed button moved or disappeared.
  const pendingFocus = useRef<PendingFocus | null>(null);

  // State
  const hasItems = items.length > 0;
  const editable = hasItems && Boolean(onMove ?? onUnpin);
  // Leave edit mode once nothing is editable (last pin removed), so a new pin doesn't
  // reopen it.
  if (editing && !editable) setEditing(false);
  const inEditMode = editing && editable;

  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;

    const list = editListRef.current;
    const target =
      findActionButton(list, pending.id, pending.action) ??
      findActionButton(list, pending.id, FOCUS_FALLBACK[pending.action]);
    target?.focus();
  }, [items]);

  // Derived data
  const editAction = inEditMode ? EDIT_ACTIONS.done : EDIT_ACTIONS.edit;
  const EditIcon = editAction.icon;

  const sidebarItems = toSidebarItems(items);
  const sections = [{ label: "", items: sidebarItems }];

  const toggleEditing = () => setEditing((current) => !current);

  const handleMoveUp = (id: string) => {
    pendingFocus.current = { id, action: "up" };
    onMove?.(id, MOVE_UP);
  };
  const handleMoveDown = (id: string) => {
    pendingFocus.current = { id, action: "down" };
    onMove?.(id, MOVE_DOWN);
  };
  const handleUnpin = (id: string, index: number) => {
    // The row disappears: continue on the next row (or the previous one at the end).
    const neighbour = items[index + 1] ?? items[index - 1];
    pendingFocus.current = neighbour ? { id: neighbour.id, action: "unpin" } : null;
    onUnpin?.(id);
  };

  return (
    <Box as="section" aria-label={labels.sectionAriaLabel}>
      <Box className={PINNED_STYLES.sectionHeader}>
        <Typography as="h2" size="xs" tone="muted">
          {labels.heading}
        </Typography>

        {editable && (
          <Button
            variant="ghost"
            iconOnly
            icon={<EditIcon />}
            aria-label={inEditMode ? labels.doneEditingLabel : labels.editLabel}
            title={inEditMode ? labels.doneEditingLabel : labels.editLabel}
            className={PINNED_STYLES.editButton}
            onClick={toggleEditing}
          />
        )}
      </Box>

      {!hasItems && (
        <Typography size="xs" tone="muted" className={PINNED_STYLES.emptyMessage}>
          {labels.emptyMessage}
        </Typography>
      )}

      {hasItems && inEditMode && (
        <Box as="ul" ref={editListRef} className={PINNED_STYLES.editList}>
          {items.map((item, index) => {
            const isFirst = index === 0;
            const isLast = index === items.length - 1;
            const caption = item.caption ?? item.group?.label;

            return (
              <Box as="li" key={item.id} data-pin-id={item.id} className={PINNED_STYLES.editRow}>
                {renderEditRowIcon(item.icon)}

                <Box as="span" className={PINNED_STYLES.editRowContent}>
                  <Typography as="span" size="sm" truncate title={item.label}>
                    {item.label}
                  </Typography>

                  {Boolean(caption) && (
                    <Typography as="span" size="xs" tone="muted" truncate title={caption}>
                      {caption}
                    </Typography>
                  )}
                </Box>

                {onMove && (
                  <>
                    <Button
                      variant="ghost"
                      iconOnly
                      icon={<ChevronUp />}
                      aria-label={labels.moveUpLabel(item.label)}
                      data-pin-action="up"
                      disabled={isFirst}
                      className={PINNED_STYLES.actionButton}
                      onClick={() => handleMoveUp(item.id)}
                    />

                    <Button
                      variant="ghost"
                      iconOnly
                      icon={<ChevronDown />}
                      aria-label={labels.moveDownLabel(item.label)}
                      data-pin-action="down"
                      disabled={isLast}
                      className={PINNED_STYLES.actionButton}
                      onClick={() => handleMoveDown(item.id)}
                    />
                  </>
                )}

                {onUnpin && (
                  <Button
                    variant="ghost"
                    iconOnly
                    icon={<X />}
                    aria-label={labels.unpinLabel(item.label)}
                    data-pin-action="unpin"
                    className={PINNED_STYLES.actionButton}
                    onClick={() => handleUnpin(item.id, index)}
                  />
                )}
              </Box>
            );
          })}
        </Box>
      )}

      {hasItems && !inEditMode && <ShellSidebar ariaLabel={labels.heading} sections={sections} />}
    </Box>
  );
}
