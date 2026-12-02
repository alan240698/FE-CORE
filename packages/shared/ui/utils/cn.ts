import { clsx } from "clsx";
import type { ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// -----------------------------------------------------------------------------
// Utilities
// -----------------------------------------------------------------------------

/**
 * Combines conditional class names and resolves conflicting Tailwind classes.
 *
 * - clsx: Handles conditional class values.
 * - twMerge: Removes conflicting Tailwind classes, keeping the later one.
 *
 * @example
 * cn("p-2", isLarge && "p-4") // "p-4"
 * cn("text-sm", "font-medium") // "text-sm font-medium"
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
