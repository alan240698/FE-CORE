import type { ReactNode } from "react";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";
import type { AppSidebarNavItem } from "./app-sidebar";
import { Box } from "./box";

// The app-wide frame: sidebar | (header -> content). Simplified port of the Archetype
// Group Design System mockup's WorkspaceShell (/home/luong/new-intranet-mockup,
// 2026-12-01) - no AI assistant dock, no command palette, no tab/breadcrumb system
// yet, see app-sidebar.tsx/app-header.tsx's own doc comments for why. `children` is
// the real page content (the part explicitly left for later).

export interface AppShellProps {
  brandName: string;
  productName: string;
  navItems: AppSidebarNavItem[];
  userName: string;
  userRole?: string;
  onSettingsClick?: () => void;
  /** The header's left-hand slot - see AppHeaderProps. */
  headerContent?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  brandName,
  productName,
  navItems,
  userName,
  userRole,
  onSettingsClick,
  headerContent,
  children,
}: AppShellProps) {
  return (
    <Box className="flex h-screen gap-2 overflow-hidden bg-surface-main p-2">
      <AppSidebar
        brandName={brandName}
        productName={productName}
        navItems={navItems}
        userName={userName}
        userRole={userRole}
        onSettingsClick={onSettingsClick}
      />
      <Box as="main" className="relative z-20 flex min-w-0 flex-1 flex-col gap-2">
        <AppHeader>{headerContent}</AppHeader>
        <Box className="min-h-0 flex-1 overflow-y-auto rounded-frame border border-line bg-surface-main p-6 shadow-float">
          {children}
        </Box>
      </Box>
    </Box>
  );
}
