"use client";

import { useMediaQuery } from "./useMediaQuery";

// Tailwind v4's default breakpoints (not overridden in theme.css), same as `sm:`/`md:`/...
const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/**
 * Whether the viewport is at least `breakpoint` wide. For choosing which component to
 * render only; use Tailwind's `sm:`/`md:` classes for styling.
 *
 * Always `false` on the server and during hydration (no viewport yet), so hydration
 * matches.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useBreakpoint(breakpoint: Breakpoint): boolean {
  return useMediaQuery(`(min-width: ${BREAKPOINTS[breakpoint]}px)`, false);
}
