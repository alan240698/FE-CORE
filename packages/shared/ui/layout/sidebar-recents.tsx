import { History } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Box } from "../atoms/box";
import { renderShellSidebarIcon, ShellSidebar } from "./shell-sidebar";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01).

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
  label: string;
}

/** The pages opened last, as a group that opens and closes, under a divider. Nothing is drawn when the list is empty. */
export function SidebarRecents({ items, max = 5, label }: SidebarRecentsProps) {
  const shown = items.slice(0, max);
  if (shown.length === 0) return null;
  return (
    <>
      <Box aria-hidden className="mx-1 border-t border-neutral-200/80" />
      <ShellSidebar
        ariaLabel={label}
        sections={[
          {
            label: "",
            items: [
              {
                label,
                icon: <History />,
                brandTrace: true,
                children: shown.map((item) => ({
                  label: item.label,
                  caption: item.caption,
                  icon: renderShellSidebarIcon(item.icon),
                  active: item.active,
                  onSelect: item.onSelect,
                })),
              },
            ],
          },
        ]}
      />
    </>
  );
}
