"use client";

import { Check, ChevronDown, ChevronUp, Pencil, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { renderShellSidebarIcon, ShellSidebar } from "./shell-sidebar";
import type { ShellSidebarItem } from "./shell-sidebar";
import { Typography } from "../../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). Every visible
// string is a required prop, no English default (.claude/rules/general.md #3) - the
// template's own defaults baked the English word "pages" into several template
// literals (e.g. `${label} pages`), so those became fully caller-composed strings
// here instead of a label + a hardcoded suffix.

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

/** The edit-mode row below renders its icon directly (not through `ShellSidebar`, so
 * none of its `ICON_CLASS` CSS applies) - this one genuinely needs its own sizing,
 * unlike `renderShellSidebarIcon`'s callers. */
function renderEditRowIcon(Icon: LucideIcon | undefined) {
  return Icon ? (
    <Icon size={15} strokeWidth={1.75} aria-hidden className="shrink-0 text-neutral-500" />
  ) : undefined;
}

/** Groups the pins in their order: a pin with a group joins the first row of that group. */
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
    const existing = groups.get(item.group.id);
    if (existing) {
      existing.children = [...(existing.children ?? []), row];
      continue;
    }
    const group: ShellSidebarItem = {
      id: item.group.id,
      label: item.group.label,
      icon: renderShellSidebarIcon(item.group.icon),
      defaultOpen: true,
      children: [row],
    };
    groups.set(item.group.id, group);
    rows.push(group);
  }
  return rows;
}

/** The pinned pages with their own heading; the Edit button lets a pin be moved or removed. */
export function SidebarPinned({ items, onMove, onUnpin, labels }: SidebarPinnedProps) {
  const [editing, setEditing] = useState(false);
  const editable = Boolean(onMove ?? onUnpin) && items.length > 0;
  const inEditMode = editing && editable;

  return (
    <Box as="section" aria-label={labels.sectionAriaLabel}>
      <Box className="mb-1 flex items-center gap-1 px-2">
        <Typography as="h2" size="xs" tone="muted">
          {labels.heading}
        </Typography>
        {editable ? (
          <Button
            variant="ghost"
            iconOnly
            icon={inEditMode ? <Check /> : <Pencil />}
            aria-label={inEditMode ? labels.doneEditingLabel : labels.editLabel}
            title={inEditMode ? labels.doneEditingLabel : labels.editLabel}
            aria-pressed={inEditMode}
            className="h-5 w-5 rounded-md text-neutral-400 hover:text-neutral-700"
            onClick={() => setEditing((v) => !v)}
          />
        ) : null}
      </Box>
      {items.length === 0 ? (
        <Typography size="xs" tone="muted" className="px-2 py-1">
          {labels.emptyMessage}
        </Typography>
      ) : inEditMode ? (
        <Box as="ul" className="flex flex-col gap-0.5">
          {items.map((item, index) => (
            <Box as="li" key={item.id} className="flex items-center gap-1 rounded-md px-2 py-1">
              {renderEditRowIcon(item.icon)}
              <Box as="span" className="flex min-w-0 flex-1 flex-col pl-1.5">
                <Typography as="span" size="sm" truncate>
                  {item.label}
                </Typography>
                {(item.caption ?? item.group?.label) ? (
                  <Typography as="span" size="xs" tone="muted" truncate>
                    {item.caption ?? item.group?.label}
                  </Typography>
                ) : null}
              </Box>
              {onMove ? (
                <>
                  <Button
                    variant="ghost"
                    iconOnly
                    icon={<ChevronUp />}
                    aria-label={labels.moveUpLabel(item.label)}
                    disabled={index === 0}
                    className="h-6 w-6 rounded-md text-neutral-500"
                    onClick={() => onMove(item.id, -1)}
                  />
                  <Button
                    variant="ghost"
                    iconOnly
                    icon={<ChevronDown />}
                    aria-label={labels.moveDownLabel(item.label)}
                    disabled={index === items.length - 1}
                    className="h-6 w-6 rounded-md text-neutral-500"
                    onClick={() => onMove(item.id, 1)}
                  />
                </>
              ) : null}
              {onUnpin ? (
                <Button
                  variant="ghost"
                  iconOnly
                  icon={<X />}
                  aria-label={labels.unpinLabel(item.label)}
                  className="h-6 w-6 rounded-md text-neutral-500"
                  onClick={() => onUnpin(item.id)}
                />
              ) : null}
            </Box>
          ))}
        </Box>
      ) : (
        <ShellSidebar
          ariaLabel={labels.heading}
          sections={[{ label: "", items: toSidebarItems(items) }]}
        />
      )}
    </Box>
  );
}
