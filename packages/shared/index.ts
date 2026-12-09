// THE ONLY public surface of @archetype/shared - named exports only, never "export *"
// (see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 2.1).
// renderWithProviders moved to @archetype/test-utils - this package is UI-only and
// must not depend on @archetype/core (state/business) just for a test helper.
//
// `ui/` is organized into atoms/layout/overlays/data-display/feedback/utils
// subfolders (2026-12-01) - each entry below still re-exports from the component's
// OWN file directly (never through a per-subfolder index.ts), so this file stays the
// single real barrel and tree-shaking is unaffected - see
// .claude/rules/components-and-hooks.md #4 for the full reasoning.

export { Button } from "./ui/atoms/button";
export type {
  ButtonOwnProps,
  ButtonProps,
  ButtonSize,
  ButtonTone,
  ButtonVariant,
} from "./ui/atoms/button";
export { Box } from "./ui/atoms/box";
export type {
  BoxOwnProps,
  BoxProps,
  BoxDisplay,
  BoxPadding,
  BoxRadius,
  BoxShadow,
} from "./ui/atoms/box";
export { Typography } from "./ui/atoms/typography";
export type {
  TypographyOwnProps,
  TypographyProps,
  TypographyVariant,
  TypographySize,
  TypographyWeight,
  TypographyAlign,
  TypographyTone,
} from "./ui/atoms/typography";
export { Avatar } from "./ui/atoms/avatar";
export type { AvatarOwnProps, AvatarProps, AvatarSize, AvatarShape } from "./ui/atoms/avatar";
export { Badge } from "./ui/atoms/badge";
export type {
  BadgeOwnProps,
  BadgeProps,
  BadgeVariant,
  BadgeTone,
  BadgeShape,
  BadgeSize,
} from "./ui/atoms/badge";
export { Link } from "./ui/atoms/link";
export type { LinkOwnProps, LinkProps, LinkVariant, LinkSize } from "./ui/atoms/link";
// Divider and Menu/MenuItem were ported from the mockup alongside the atoms above,
// deleted for having 0 real consumer (rule-of-2, see .claude/rules/general.md #1),
// and re-added 2026-12-01 together with the full layout-system port below, which
// gives both a real consumer (ShellSidebar's section divider, ProductSwitcher's
// dropdown).
export { Divider } from "./ui/atoms/divider";
export type { DividerProps, DividerOrientation, DividerVariant } from "./ui/atoms/divider";
export { TextField } from "./ui/atoms/text-field";
export type { TextFieldProps } from "./ui/atoms/text-field";

export {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "./ui/data-display/table";
export { ErrorFallback } from "./ui/feedback/error-fallback";
export type { ErrorFallbackProps } from "./ui/feedback/error-fallback";

export { Menu, MenuItem } from "./ui/overlays/menu";
export type { MenuProps, MenuItemProps, MenuPlacement, MenuPoint } from "./ui/overlays/menu";
export { NotificationsMenu } from "./ui/overlays/notifications-menu";
export type {
  NotificationItem,
  NotificationsMenuLabels,
  NotificationsMenuProps,
} from "./ui/overlays/notifications-menu";
export { CommandPalette, CommandPaletteTrigger } from "./ui/overlays/command-palette";
export type {
  CommandPaletteItem,
  CommandPaletteLabels,
  CommandPaletteTriggerLabels,
} from "./ui/overlays/command-palette";
export { NewTabDialog } from "./ui/overlays/new-tab-dialog/new-tab-dialog";
export type {
  NewTabArea,
  NewTabCapability,
  NewTabDialogLabels,
  NewTabDialogProps,
  NewTabPage,
} from "./ui/overlays/new-tab-dialog/new-tab-dialog";

// The full layout system (AppFrame/TabStrip/Breadcrumb/ShellSidebar/CommandPalette/
// NewTabDialog/...), ported from /home/luong/streamlined-intranet-layout (2026-12-01),
// replacing the previous static AppShell/AppSidebar/AppHeader skeleton.
export { AppFrame, useAppFrame } from "./ui/layout/frame/app-frame";
export type { AppFrameProps } from "./ui/layout/frame/app-frame";
export { AppSidebar } from "./ui/layout/frame/app-sidebar";
export type { AppSidebarProps } from "./ui/layout/frame/app-sidebar";
export { AppHeader } from "./ui/layout/frame/app-header";
export type { AppHeaderProps } from "./ui/layout/frame/app-header";
export { PageBody } from "./ui/layout/frame/page-body";
export type { PageBodyProps } from "./ui/layout/frame/page-body";
export { PageHeader } from "./ui/layout/frame/page-header";
export type { PageHeaderProps } from "./ui/layout/frame/page-header";
export { LanguageSwitcher } from "./ui/layout/language-switcher";
export type { LanguageSwitcherProps } from "./ui/layout/language-switcher";
export { ProductSwitcher } from "./ui/layout/sidebar/product-switcher";
export type { ProductOption, ProductSwitcherProps } from "./ui/layout/sidebar/product-switcher";
export { SidebarAccount } from "./ui/layout/sidebar/sidebar-account";
export type { SidebarAccountProps } from "./ui/layout/sidebar/sidebar-account";
export { ShellSidebar } from "./ui/layout/sidebar/shell-sidebar";
export type {
  ShellSidebarItem,
  ShellSidebarSection,
  ShellSidebarProps,
} from "./ui/layout/sidebar/shell-sidebar";
export { SidebarSearch } from "./ui/layout/sidebar/sidebar-search";
export type { SidebarSearchProps } from "./ui/layout/sidebar/sidebar-search";
export { SidebarPinned } from "./ui/layout/sidebar/sidebar-pinned";
export type {
  SidebarPinGroup,
  SidebarPinnedItem,
  SidebarPinnedLabels,
  SidebarPinnedProps,
} from "./ui/layout/sidebar/sidebar-pinned";
export { SidebarRecents } from "./ui/layout/sidebar/sidebar-recents";
export type { SidebarRecentItem, SidebarRecentsProps } from "./ui/layout/sidebar/sidebar-recents";
export { TabStrip } from "./ui/layout/tab-strip";
export type { TabStripTab, TabStripAction, TabStripProps } from "./ui/layout/tab-strip";
export { Breadcrumb } from "./ui/layout/breadcrumb";
export type { BreadcrumbItem, BreadcrumbProps } from "./ui/layout/breadcrumb";
export { WorkspaceChrome } from "./ui/layout/workspace/workspace-chrome";
export type { WorkspaceChromeProps, WorkspaceRouter } from "./ui/layout/workspace/workspace-chrome";
export { WORKSPACE_PAGES, WORKSPACE_ZONES } from "./ui/layout/workspace/pages";
export type { WorkspacePageDefinition, WorkspaceZone } from "./ui/layout/workspace/pages";

export { cn } from "./ui/utils/cn";

export { useDebounce } from "./hooks/useDebounce";
export { useThrottle } from "./hooks/useThrottle";
export { useControllableState } from "./hooks/useControllableState";
export type { UseControllableStateOptions } from "./hooks/useControllableState";
export { useBreakpoint } from "./hooks/useBreakpoint";
export type { Breakpoint } from "./hooks/useBreakpoint";
export { useStoredFlag } from "./hooks/useStoredFlag";
export { useMediaQuery, DESKTOP_QUERY } from "./hooks/useMediaQuery";
export { useWorkspaceTabs } from "./hooks/useWorkspaceTabs";

// Common/cross-cutting hooks (2026-12-07) - researched against both the real backend
// contract (archetype-intranet-new) and established library patterns before being
// built; see usePagination.ts's own doc comment for the full rationale, and each
// individual hook's own doc comment for what it is/isn't built against.
export { usePagination } from "./hooks/usePagination";
export type { UsePaginationOptions, UsePaginationResult } from "./hooks/usePagination";
export { useSort } from "./hooks/useSort";
export type { SortDirection, UseSortOptions, UseSortResult } from "./hooks/useSort";
export { useFilter } from "./hooks/useFilter";
export type { UseFilterOptions, UseFilterResult } from "./hooks/useFilter";
export { useCache, clearCache } from "./hooks/useCache";
export { useLazyLoad } from "./hooks/useLazyLoad";
export type { UseLazyLoadOptions, UseLazyLoadResult } from "./hooks/useLazyLoad";
export { usePrefetch } from "./hooks/usePrefetch";
export type { UsePrefetchOptions, UsePrefetchHandlers } from "./hooks/usePrefetch";
export { useWebSocket } from "./hooks/useWebSocket";
export type {
  WebSocketReadyState,
  UseWebSocketOptions,
  UseWebSocketResult,
} from "./hooks/useWebSocket";
export { useRateLimit, parseRateLimitHeaders } from "./hooks/useRateLimit";
export type { RateLimitInfo, UseRateLimitResult } from "./hooks/useRateLimit";
export { useCaptcha } from "./hooks/useCaptcha";
export type { UseCaptchaOptions, UseCaptchaResult } from "./hooks/useCaptcha";
export { useSessionMonitor } from "./hooks/useSessionMonitor";
export type { UseSessionMonitorOptions, UseSessionMonitorResult } from "./hooks/useSessionMonitor";
export { useInputSanitizer } from "./hooks/useInputSanitizer";
export type { UseInputSanitizerOptions, UseInputSanitizerResult } from "./hooks/useInputSanitizer";
export { useFileUpload, validateFile } from "./hooks/useFileUpload";
export type {
  UploadStatus,
  FileValidationOptions,
  UseFileUploadOptions,
  UseFileUploadResult,
} from "./hooks/useFileUpload";
export { useImageUpload, resizeImage } from "./hooks/useImageUpload";
export type { ImageResizeOptions, UseImageUploadOptions } from "./hooks/useImageUpload";
export { useDocumentUpload, DEFAULT_DOCUMENT_EXTENSIONS } from "./hooks/useDocumentUpload";
export type { UseDocumentUploadOptions } from "./hooks/useDocumentUpload";
export { useChunkUpload } from "./hooks/useChunkUpload";
export type {
  ChunkUploadInitResult,
  ChunkUploadProgressEvent,
  UseChunkUploadOptions,
  UseChunkUploadResult,
} from "./hooks/useChunkUpload";
