import { History } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Box } from "../../atoms/box";
import { renderShellSidebarIcon, ShellSidebar } from "./shell-sidebar";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const DEFAULT_MAX_ITEMS = 5;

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
function toSidebarItems(items: SidebarRecentItem[]) {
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
  // Derived data
  const shownItems = items.slice(0, max);
  const hasItems = shownItems.length > 0;

  const navigationLabel = sectionAriaLabel ?? label;

  const recentRows = toSidebarItems(shownItems);

  const sections = [
    {
      label: "",
      items: [
        {
          label,
          icon: RECENTS_ICON,
          brandTrace: true,
          children: recentRows,
        },
      ],
    },
  ];

  if (!hasItems) return null;

  return (
    <>
      <Box aria-hidden className={RECENTS_STYLES.divider} />

      <ShellSidebar ariaLabel={navigationLabel} sections={sections} />
    </>
  );
}
