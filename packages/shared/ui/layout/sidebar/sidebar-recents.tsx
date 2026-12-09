import { History } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Box } from "../../atoms/box";
import { renderShellSidebarIcon, ShellSidebar } from "./shell-sidebar";
import type { ShellSidebarItem, ShellSidebarSection } from "./shell-sidebar";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const DEFAULT_MAX_ITEMS = 5;

// The group's id: its open/closed state is stored under it, and the label is translated.
const RECENTS_GROUP_ID = "recents";

const RECENTS_STYLES = {
  divider: "mx-1 border-t border-neutral-200/80",
} as const;

const RECENTS_ICON = <History />;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface SidebarRecentItem {
  id: string;
  label: string;
  /** A muted second line, such as the area the page belongs to. */
  caption?: string;
  icon?: LucideIcon;
  active?: boolean;
  onSelect: () => void;
}

export interface SidebarRecentsProps {
  items: SidebarRecentItem[];
  /** How many are shown; the rest are dropped. */
  max?: number;
  /** The visible heading, e.g. "Recents". */
  label: string;
  /** Accessible name of the inner nav landmark. */
  sectionAriaLabel?: string;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/** Converts recent items into ShellSidebar child rows. */
function toSidebarItems(items: SidebarRecentItem[]): ShellSidebarItem[] {
  return items.map((item) => ({
    id: item.id,
    label: item.label,
    caption: item.caption,
    icon: renderShellSidebarIcon(item.icon),
    active: item.active,
    onSelect: item.onSelect,
  }));
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/** The pages opened last, as a group that opens and closes, under a divider. */
export function SidebarRecents({
  items,
  max = DEFAULT_MAX_ITEMS,
  label,
  sectionAriaLabel,
}: SidebarRecentsProps) {
  const shownItems = items.slice(0, Math.max(0, max));
  if (shownItems.length === 0) return null;

  const sections: ShellSidebarSection[] = [
    {
      label: "",
      items: [
        {
          id: RECENTS_GROUP_ID,
          label,
          icon: RECENTS_ICON,
          brandTrace: true,
          children: toSidebarItems(shownItems),
        },
      ],
    },
  ];

  return (
    <>
      <Box aria-hidden className={RECENTS_STYLES.divider} />

      <ShellSidebar ariaLabel={sectionAriaLabel ?? label} sections={sections} />
    </>
  );
}
