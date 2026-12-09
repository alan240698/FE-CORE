"use client";

import { Menu, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { cn } from "../../utils/cn";
import { uiDividerLine, uiMutedIcon } from "../../utils/ui-surface";
import { useAppFrame } from "./app-frame";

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

function renderNavigationButton(
  frame: ReturnType<typeof useAppFrame>,
  openNavigationLabel: string,
) {
  if (!frame) return null;

  return (
    <Button
      variant="ghost"
      iconOnly
      icon={<Menu />}
      aria-label={openNavigationLabel}
      aria-haspopup="dialog"
      aria-expanded={frame.sidebarOpen}
      className={cn(uiMutedIcon, "md:hidden")}
      onClick={frame.openSidebar}
    />
  );
}

function renderNewTabButton(onNewTab: AppHeaderProps["onNewTab"], newTabLabel: string) {
  if (!onNewTab) return null;

  return (
    <Button
      variant="ghost"
      iconOnly
      icon={<Plus />}
      aria-label={newTabLabel}
      title={newTabLabel}
      className={uiMutedIcon}
      onClick={onNewTab}
    />
  );
}

function renderActions(actions?: ReactNode) {
  if (!actions) return null;

  return (
    <>
      <Box aria-hidden className={cn(uiDividerLine, "shrink-0 bg-neutral-200")} />
      {actions}
    </>
  );
}

/**
 * The top row of the main area: content, new tab button,
 * divider and actions. Also supports mobile sidebar navigation.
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
      {renderNavigationButton(frame, openNavigationLabel)}

      <Box className="flex h-full min-w-0 flex-1 items-center">{children}</Box>

      {renderNewTabButton(onNewTab, newTabLabel)}

      {renderActions(actions)}
    </Box>
  );
}
