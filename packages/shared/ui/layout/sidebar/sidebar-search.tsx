"use client";

import { useSyncExternalStore } from "react";
import { CommandPaletteTrigger } from "../../overlays/command-palette";
import type { CommandPaletteTriggerLabels } from "../../overlays/command-palette";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const PLATFORM_PATTERN = /Mac|iPhone|iPad/;

const KEYBOARD_SHORTCUT = {
  mac: "⌘ K",
  other: "Ctrl K",
} as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface SidebarSearchProps {
  onOpen: () => void;
  labels: CommandPaletteTriggerLabels;
  collapsed?: boolean;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

const subscribeToNothing = () => () => {};

/** Reads the platform-specific keyboard shortcut. */
function getPlatformShortcut() {
  const isApplePlatform = PLATFORM_PATTERN.test(navigator.platform);

  return isApplePlatform ? KEYBOARD_SHORTCUT.mac : KEYBOARD_SHORTCUT.other;
}

/** Returns null during server rendering to avoid platform-dependent hydration. */
function getServerShortcut() {
  return null;
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/** The quick-search button of the sidebar, showing the keyboard shortcut of this platform. */
export function SidebarSearch({ onOpen, labels, collapsed = false }: SidebarSearchProps) {
  const shortcut = useSyncExternalStore(subscribeToNothing, getPlatformShortcut, getServerShortcut);

  return (
    <CommandPaletteTrigger
      onOpen={onOpen}
      labels={labels}
      collapsed={collapsed}
      shortcut={shortcut ?? undefined}
    />
  );
}
