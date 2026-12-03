"use client";

import { Check, ChevronDown, ChevronUp, Pencil, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { renderShellSidebarIcon, ShellSidebar } from "./shell-sidebar";
import type { ShellSidebarItem } from "./shell-sidebar";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const PINNED_STYLES = {
  sectionHeader: "mb-1 flex items-center gap-1 px-2",
  editButton: "h-5 w-5 rounded-md text-neutral-400 hover:text-neutral-700",
  emptyMessage: "px-2 py-1",
  editList: "flex flex-col gap-0.5",
  editRow: "flex items-center gap-1 rounded-md px-2 py-1",
  editRowIcon: "shrink-0 text-neutral-500",
  editRowContent: "flex min-w-0 flex-1 flex-col pl-1.5",
  actionButton: "h-6 w-6 rounded-md text-neutral-500",
} as const;

const EDIT_ICON_SIZE = 15;
const EDIT_ICON_STROKE_WIDTH = 1.75;

const MOVE_UP = -1 as const;
const MOVE_DOWN = 1 as const;

const EDIT_ACTIONS = {
  edit: {
    icon: Pencil,
    variant: "edit",
  },
  done: {
    icon: Check,
    variant: "done",
  },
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

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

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

/** The pinned pages with their own heading; the Edit button lets a pin be moved or removed. */
export function SidebarPinned({ items, onMove, onUnpin, labels }: SidebarPinnedProps) {
  const [editing, setEditing] = useState(false);

  // State
  const hasItems = items.length > 0;
  const editable = hasItems && Boolean(onMove ?? onUnpin);
  const inEditMode = editing && editable;

  // Derived data
  const editAction = inEditMode ? EDIT_ACTIONS.done : EDIT_ACTIONS.edit;
  const EditIcon = editAction.icon;

  const sidebarItems = toSidebarItems(items);
  const sections = [{ label: "", items: sidebarItems }];

  const toggleEditing = () => setEditing((current) => !current);

  const handleMoveUp = (id: string) => onMove?.(id, MOVE_UP);
  const handleMoveDown = (id: string) => onMove?.(id, MOVE_DOWN);
  const handleUnpin = (id: string) => onUnpin?.(id);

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
            aria-pressed={inEditMode}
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
        <Box as="ul" className={PINNED_STYLES.editList}>
          {items.map((item, index) => {
            const isFirst = index === 0;
            const isLast = index === items.length - 1;
            const caption = item.caption ?? item.group?.label;

            return (
              <Box as="li" key={item.id} className={PINNED_STYLES.editRow}>
                {renderEditRowIcon(item.icon)}

                <Box as="span" className={PINNED_STYLES.editRowContent}>
                  <Typography as="span" size="sm" truncate>
                    {item.label}
                  </Typography>

                  {caption && (
                    <Typography as="span" size="xs" tone="muted" truncate>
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
                      disabled={isFirst}
                      className={PINNED_STYLES.actionButton}
                      onClick={() => handleMoveUp(item.id)}
                    />

                    <Button
                      variant="ghost"
                      iconOnly
                      icon={<ChevronDown />}
                      aria-label={labels.moveDownLabel(item.label)}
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
                    className={PINNED_STYLES.actionButton}
                    onClick={() => handleUnpin(item.id)}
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
