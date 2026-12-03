"use client";

import { useSyncExternalStore } from "react";
import { CommandPaletteTrigger } from "../../overlays/command-palette";
import type { CommandPaletteTriggerLabels } from "../../overlays/command-palette";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01).

export interface SidebarSearchProps {
  onOpen: () => void;
  labels: CommandPaletteTriggerLabels;
  collapsed?: boolean;
}

const subscribeToNothing = () => () => {};

/** The shortcut as this platform writes it; null on the server, which cannot know the platform. */
function readShortcut() {
  return /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
}

/** The quick-search button of the sidebar, showing the keyboard shortcut of this platform. */
export function SidebarSearch({ onOpen, labels, collapsed }: SidebarSearchProps) {
  const shortcut = useSyncExternalStore(subscribeToNothing, readShortcut, () => null);
  return (
    <CommandPaletteTrigger
      onOpen={onOpen}
      labels={labels}
      collapsed={collapsed}
      shortcut={shortcut ?? undefined}
    />
  );
}
