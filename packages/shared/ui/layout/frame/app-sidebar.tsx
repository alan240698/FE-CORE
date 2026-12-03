import type { ReactNode } from "react";
import { Box } from "../../atoms/box";
import { cn } from "../../utils/cn";

export interface AppSidebarProps {
  /** The 48 px top row, the same height as `AppHeader` (usually `ProductSwitcher`). */
  header?: ReactNode;
  /** Under the header, outside the scrolling list (usually `SidebarSearch`). */
  search?: ReactNode;
  /** The navigation; it scrolls when it is taller than the sidebar (usually one or more `ShellSidebar`). */
  children: ReactNode;
  /** Pinned above the account row (a promo card, a help link). */
  bottom?: ReactNode;
  /** The last row (usually `SidebarAccount`). */
  account?: ReactNode;
  ariaLabel: string;
  className?: string;
}

function renderSidebarSearch(search?: ReactNode) {
  if (!search) return null;

  return <Box className="shrink-0 px-3 pt-3">{search}</Box>;
}

function renderSidebarBottom(bottom?: ReactNode) {
  if (!bottom) return null;

  return <Box className="shrink-0 px-3 pb-2">{bottom}</Box>;
}

/**
 * The left sidebar layout: header, search, scrolling navigation,
 * and pinned bottom content with account section.
 */
export function AppSidebar({
  header,
  search,
  children,
  bottom,
  account,
  ariaLabel,
  className,
}: AppSidebarProps) {
  const sidebarClassName = cn(
    "sidebar relative z-10 flex h-full w-60 shrink-0 flex-col overflow-hidden rounded-frame border border-neutral-200 bg-surface-sidebar shadow-float-soft",
    className,
  );

  return (
    <Box as="aside" aria-label={ariaLabel} className={sidebarClassName}>
      {header}

      {renderSidebarSearch(search)}

      <Box className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
        <Box className="flex flex-col gap-3.5">{children}</Box>
      </Box>

      {renderSidebarBottom(bottom)}

      {account}
    </Box>
  );
}
