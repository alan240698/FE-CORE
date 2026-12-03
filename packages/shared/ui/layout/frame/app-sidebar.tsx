import type { ReactNode } from "react";
import { Box } from "../../atoms/box";
import { cn } from "../../utils/cn";

// Replaces the previous static-nav-list AppSidebar (see packages/shared/index.ts's
// own comment and app-frame.tsx's doc comment) - ported from
// /home/luong/streamlined-intranet-layout (2026-12-01). Purely slot-based (no
// hardcoded text of its own): `header` is usually `ProductSwitcher`, `search` is
// usually `SidebarSearch`, `children` is one or more `ShellSidebar`s, `account` is
// usually `SidebarAccount`.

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

/** The left column: header, search, scrolling navigation, then what stays at the bottom. */
export function AppSidebar({
  header,
  search,
  children,
  bottom,
  account,
  ariaLabel,
  className,
}: AppSidebarProps) {
  return (
    <Box
      as="aside"
      aria-label={ariaLabel}
      className={cn(
        "sidebar relative z-10 flex h-full w-60 shrink-0 flex-col overflow-hidden rounded-frame border border-neutral-200 bg-surface-sidebar shadow-float-soft",
        className,
      )}
    >
      {header}
      {search ? <Box className="shrink-0 px-3 pt-3">{search}</Box> : null}
      <Box className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
        <Box className="flex flex-col gap-3.5">{children}</Box>
      </Box>
      {bottom ? <Box className="shrink-0 px-3 pb-2">{bottom}</Box> : null}
      {account}
    </Box>
  );
}
