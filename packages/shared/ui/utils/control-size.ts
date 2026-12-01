// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). The one height of
// every control (Button already encodes its own version of this; CommandPaletteTrigger
// is the first consumer that needs the constant directly, to match Button's height
// without being a Button itself). Change a height here, nowhere else.
export const CONTROL_SIZE = {
  sm: { height: "h-9", paddingX: "px-3", iconSize: 14 },
  md: { height: "h-9", paddingX: "px-3", iconSize: 16 },
  lg: { height: "h-9", paddingX: "px-3", iconSize: 20 },
} as const;

export type ControlSize = keyof typeof CONTROL_SIZE;
