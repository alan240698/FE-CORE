// THE ONLY public surface of @archetype/shared - named exports only, never "export *"
// (see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 2.1).
// renderWithProviders moved to @archetype/test-utils - this package is UI-only and
// must not depend on @archetype/core (state/business) just for a test helper.

export { Button } from "./ui/button";
export type {
  ButtonOwnProps,
  ButtonProps,
  ButtonSize,
  ButtonTone,
  ButtonVariant,
} from "./ui/button";
export { Table, TableHeader, TableBody, TableRow, TableCell } from "./ui/table";
export { PageHeader } from "./ui/page-header";
export type { PageHeaderProps } from "./ui/page-header";
export { ErrorFallback } from "./ui/error-fallback";
export type { ErrorFallbackProps } from "./ui/error-fallback";
export { LanguageSwitcher } from "./ui/language-switcher";
export type { LanguageSwitcherProps } from "./ui/language-switcher";
export { cn } from "./ui/cn";

// Atoms ported from the Archetype Group Design System mockup (2026-12-01) - see each
// file's own doc comment.
export { Box } from "./ui/box";
export type { BoxOwnProps, BoxProps, BoxDisplay, BoxPadding, BoxRadius, BoxShadow } from "./ui/box";
export { Typography } from "./ui/typography";
export type {
  TypographyOwnProps,
  TypographyProps,
  TypographyVariant,
  TypographySize,
  TypographyWeight,
  TypographyAlign,
  TypographyTone,
} from "./ui/typography";
export { Avatar } from "./ui/avatar";
export type { AvatarOwnProps, AvatarProps, AvatarSize, AvatarShape } from "./ui/avatar";
// Divider and Menu/MenuItem were ported from the mockup alongside the atoms above but
// had 0 real consumer anywhere in this repo - removed per the rule-of-2 (see
// .claude/rules/general.md #1; this repo has already deleted 2 speculative
// abstractions before, ticketSlice.statusFilter/httpClient, for the same reason). Add
// them back WITH their first real consumer (e.g. a working multi-product switcher or
// a real notifications dropdown), not ahead of it.

// App shell skeleton (sidebar/header/footer) - see app-shell.tsx's own doc comment for
// what is deliberately NOT included yet (tabs, breadcrumb, AI panel, command palette).
export { AppShell } from "./ui/app-shell";
export type { AppShellProps } from "./ui/app-shell";
export { AppSidebar } from "./ui/app-sidebar";
export type { AppSidebarProps, AppSidebarNavItem } from "./ui/app-sidebar";
export { AppHeader } from "./ui/app-header";
export type { AppHeaderProps } from "./ui/app-header";

export { useDebounce } from "./hooks/useDebounce";
export { useThrottle } from "./hooks/useThrottle";
export { useControllableState } from "./hooks/useControllableState";
export type { UseControllableStateOptions } from "./hooks/useControllableState";
export { useBreakpoint } from "./hooks/useBreakpoint";
export type { Breakpoint } from "./hooks/useBreakpoint";
