// THE ONLY public surface of @archetype/shared - named exports only, never "export *"
// (see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 2.1).
// renderWithProviders moved to @archetype/test-utils - this package is UI-only and
// must not depend on @archetype/core (state/business) just for a test helper.

export { Button } from "./ui/button";
export type { ButtonProps } from "./ui/button";
export { Table, TableHeader, TableBody, TableRow, TableCell } from "./ui/table";
export { PageHeader } from "./ui/page-header";
export type { PageHeaderProps } from "./ui/page-header";
export { ErrorFallback } from "./ui/error-fallback";
export type { ErrorFallbackProps } from "./ui/error-fallback";
export { LanguageSwitcher } from "./ui/language-switcher";
export { cn } from "./ui/cn";

export { useDebounce } from "./hooks/useDebounce";
export { useThrottle } from "./hooks/useThrottle";
export { useControllableState } from "./hooks/useControllableState";
export type { UseControllableStateOptions } from "./hooks/useControllableState";
export { useBreakpoint } from "./hooks/useBreakpoint";
export type { Breakpoint } from "./hooks/useBreakpoint";
