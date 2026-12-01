"use client";

import { Settings } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "./avatar";
import { Box } from "./box";
import { cn } from "./cn";
import { Typography } from "./typography";

// Simplified port of the Archetype Group Design System mockup's app shell
// (/home/luong/new-intranet-mockup, src/app/(app)/_components/shell/Sidebar.tsx,
// 2026-12-01) - the FRAME only (floating panel, product header, static nav list,
// user-profile footer). Deliberately dropped for this first pass (own task, not this
// one): the animated tree-branch nav (ShellSidebar), pinned/recent pages, the command
// palette trigger, the AI assistant promo card - all of those are tied to the
// tab/page-catalog content system this repo doesn't have yet. Add them back once that
// content layer exists, rather than guessing its shape now.

export interface AppSidebarNavItem {
  label: string;
  href: string;
  icon?: ReactNode;
  active?: boolean;
}

export interface AppSidebarProps {
  /** The product name shown under the logo in the sidebar header - e.g. "Archetype Group". */
  brandName: string;
  /** The product/zone name shown above it - e.g. "Intranet portal". */
  productName: string;
  navItems: AppSidebarNavItem[];
  userName: string;
  userRole?: string;
  /** Called when the small gear icon in the footer is pressed - e.g. open a settings/guide dialog. Omit to hide the button. */
  onSettingsClick?: () => void;
}

/** Sidebar header: logo + product name - a static row for now (no multi-product switcher yet, see this file's own doc comment). */
function SidebarBrand({ brandName, productName }: { brandName: string; productName: string }) {
  return (
    <Box className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-3">
      <Box className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md bg-primary text-xs font-semibold text-white">
        {brandName.charAt(0)}
      </Box>
      <Box className="flex min-w-0 flex-col text-left">
        <Typography as="span" size="xs" tone="muted" className="leading-none">
          {productName}
        </Typography>
        <Typography as="span" size="sm" weight="semibold" truncate className="leading-tight">
          {brandName}
        </Typography>
      </Box>
    </Box>
  );
}

function SidebarNav({ items }: { items: AppSidebarNavItem[] }) {
  return (
    <Box as="nav" aria-label="Primary" className="flex flex-col gap-0.5">
      {items.map((item) => (
        <a
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "motion-colors group flex items-center gap-2.5 rounded-full px-3 py-2",
            item.active ? "bg-neutral-100" : "hover:bg-neutral-100/70",
          )}
        >
          {item.icon ? (
            <span
              className={cn(
                "shrink-0 [&_svg]:size-[15px] [&_svg]:stroke-[1.5]",
                item.active ? "text-neutral-900" : "text-neutral-400 group-hover:text-neutral-600",
              )}
              aria-hidden
            >
              {item.icon}
            </span>
          ) : null}
          <Typography
            as="span"
            size="sm"
            weight={item.active ? "semibold" : "normal"}
            tone={item.active ? "default" : "muted"}
            truncate
            className="min-w-0 flex-1"
          >
            {item.label}
          </Typography>
        </a>
      ))}
    </Box>
  );
}

/** The user-profile block pinned at the bottom of the sidebar. */
function SidebarFooter({
  userName,
  userRole,
  onSettingsClick,
}: Pick<AppSidebarProps, "userName" | "userRole" | "onSettingsClick">) {
  return (
    <Box className="flex shrink-0 items-center gap-1 border-t border-neutral-200 p-2">
      <Avatar fallback={userName.charAt(0)} size="sm" />
      <Box as="span" className="flex min-w-0 flex-1 flex-col pl-1">
        <Typography as="span" size="sm" weight="medium" truncate>
          {userName}
        </Typography>
        {userRole ? (
          <Typography as="span" size="xs" tone="muted" truncate>
            {userRole}
          </Typography>
        ) : null}
      </Box>
      {onSettingsClick ? (
        <button
          type="button"
          aria-label="Settings"
          title="Settings"
          onClick={onSettingsClick}
          className="motion-colors flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
        >
          <Settings size={16} />
        </button>
      ) : null}
    </Box>
  );
}

export function AppSidebar({
  brandName,
  productName,
  navItems,
  userName,
  userRole,
  onSettingsClick,
}: AppSidebarProps) {
  return (
    <Box
      as="aside"
      aria-label="Primary"
      className="sidebar relative z-10 flex h-full w-60 shrink-0 flex-col overflow-hidden rounded-frame border border-neutral-200 bg-surface-sidebar shadow-float-soft"
    >
      <SidebarBrand brandName={brandName} productName={productName} />
      <Box className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
        <SidebarNav items={navItems} />
      </Box>
      <SidebarFooter userName={userName} userRole={userRole} onSettingsClick={onSettingsClick} />
    </Box>
  );
}
