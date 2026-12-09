import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

// tailwind-merge only knows Tailwind's default scale: without the custom names of
// packages/tailwind-config/theme.css, `p-sm` + `p-4` would both be kept and a caller's
// override could lose. Keep these lists in step with theme.css.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ["xs", "sm", "md", "lg", "xl", "2xl"],
      borderRadius: ["control", "card", "frame"],
    },
    classGroups: {
      shadow: [{ shadow: ["raised", "pressed", "popover", "float", "float-soft"] }],
    },
  },
});

// -----------------------------------------------------------------------------
// Utilities
// -----------------------------------------------------------------------------

/**
 * Joins conditional class names (clsx); the later of conflicting Tailwind classes wins (twMerge).
 *
 * @example
 * cn("p-2", isLarge && "p-4") // "p-4"
 * cn("text-sm", "font-medium") // "text-sm font-medium"
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
