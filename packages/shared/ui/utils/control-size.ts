/**
 * Shared control sizing tokens.
 *
 * All controls use a consistent height of 36px regardless of size,
 * ensuring visual alignment when multiple controls appear in one row.
 *
 * Update control dimensions here instead of redefining them
 * inside individual components.
 */

export const CONTROL_SIZE = {
  sm: {
    height: "h-9",
    square: "h-9 w-9 p-0",
    text: "text-sm",
    paddingX: "px-3",
    iconSize: 14,
    icon: "[&>svg]:h-3.5 [&>svg]:w-3.5",
  },
  md: {
    height: "h-9",
    square: "h-9 w-9 p-0",
    text: "text-sm",
    paddingX: "px-3",
    iconSize: 16,
    icon: "[&>svg]:h-4 [&>svg]:w-4",
  },
  lg: {
    height: "h-9",
    square: "h-9 w-9 p-0",
    text: "text-sm",
    paddingX: "px-3",
    iconSize: 20,
    icon: "[&>svg]:h-5 [&>svg]:w-5",
  },
} as const;

export type ControlSize = keyof typeof CONTROL_SIZE;
