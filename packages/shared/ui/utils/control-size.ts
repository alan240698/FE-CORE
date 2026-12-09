/**
 * Shared control sizing tokens. Every control is 36px tall regardless of size, so
 * controls in one row align. Change dimensions here, not in components.
 */

const CONTROL_BOX = {
  height: "h-9",
  square: "h-9 w-9 p-0",
  text: "text-sm",
  paddingX: "px-3",
} as const;

export const CONTROL_SIZE = {
  sm: { ...CONTROL_BOX, icon: "[&>svg]:h-3.5 [&>svg]:w-3.5" },
  md: { ...CONTROL_BOX, icon: "[&>svg]:h-4 [&>svg]:w-4" },
  lg: { ...CONTROL_BOX, icon: "[&>svg]:h-5 [&>svg]:w-5" },
} as const;

export type ControlSize = keyof typeof CONTROL_SIZE;
