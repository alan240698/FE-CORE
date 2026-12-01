import { Bell } from "lucide-react";
import type { ReactNode } from "react";
import { Box } from "./box";

// Simplified port of the Archetype Group Design System mockup's app shell
// (/home/luong/new-intranet-mockup, src/app/(app)/_components/shell/TopBar.tsx,
// 2026-12-01) - the floating header BAR only. The tab strip and the breadcrumb below
// it are tied to a tab/page-catalog content system this repo doesn't have yet (see
// app-sidebar.tsx's own doc comment for the same reasoning) - `children` is this bar's
// left-hand slot for whatever that content layer ends up needing (a page title, a
// breadcrumb...), so this component doesn't need to change shape once that exists.
// The bell is a static icon for now too - real notification data is a feature, not
// part of this frame.
//
// No "use client" - the bell has no onClick yet (nothing to wire a Client boundary
// for). Add it back the moment a real click handler is attached (see
// .claude/rules/components-and-hooks.md #1).

export interface AppHeaderProps {
  /** Left-hand content - a page title, a breadcrumb, or nothing yet. */
  children?: ReactNode;
  /** Accessible label for the (currently non-interactive) bell icon - see .claude/rules/general.md #3: no hardcoded UI text in this package. */
  notificationsLabel: string;
}

export function AppHeader({ children, notificationsLabel }: AppHeaderProps) {
  return (
    <Box
      as="header"
      className="flex h-12 shrink-0 items-center gap-2 overflow-hidden rounded-frame border border-line bg-surface-main px-3 shadow-float"
    >
      <Box className="flex min-w-0 flex-1 items-center">{children}</Box>
      <Box
        as="span"
        aria-label={notificationsLabel}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-500"
      >
        <Bell size={18} />
      </Box>
    </Box>
  );
}
