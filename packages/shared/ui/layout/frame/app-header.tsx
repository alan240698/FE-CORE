"use client";

import { Menu, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { useAppFrame } from "./app-frame";

// Replaces the previous static-bar AppHeader (see packages/shared/index.ts's own
// comment) - ported from /home/luong/streamlined-intranet-layout (2026-12-01). Every
// visible string is a required prop, no English default (.claude/rules/general.md #3).

export interface AppHeaderProps {
  /** The left part, which takes the free width (usually `TabStrip`, or a title). */
  children?: ReactNode;
  /** Shows a "+" button after the children. */
  onNewTab?: () => void;
  newTabLabel: string;
  openNavigationLabel: string;
  /** The right part, after a divider (usually `NotificationsMenu`). */
  actions?: ReactNode;
}

/**
 * The top row of the main area: content | + | divider | actions. 48 px, the same as
 * the sidebar header. Inside an `AppFrame`, a phone also gets the button that opens
 * the sidebar drawer.
 */
export function AppHeader({
  children,
  onNewTab,
  newTabLabel,
  openNavigationLabel,
  actions,
}: AppHeaderProps) {
  const frame = useAppFrame();
  return (
    <Box
      as="header"
      className="flex h-12 shrink-0 items-center gap-2 overflow-hidden rounded-frame border border-line bg-surface-main px-2 shadow-float"
    >
      {frame ? (
        <Button
          variant="ghost"
          iconOnly
          icon={<Menu />}
          aria-label={openNavigationLabel}
          aria-expanded={frame.sidebarOpen}
          className="shrink-0 text-neutral-500 md:hidden"
          onClick={frame.openSidebar}
        />
      ) : null}
      <Box className="flex h-full min-w-0 flex-1 items-center">{children}</Box>
      {onNewTab ? (
        <Button
          variant="ghost"
          iconOnly
          icon={<Plus />}
          aria-label={newTabLabel}
          title={newTabLabel}
          className="shrink-0 text-neutral-500"
          onClick={onNewTab}
        />
      ) : null}
      {actions ? (
        <>
          <Box aria-hidden className="h-4 w-px shrink-0 bg-neutral-200" />
          {actions}
        </>
      ) : null}
    </Box>
  );
}
