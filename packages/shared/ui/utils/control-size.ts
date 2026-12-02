// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). The one height of
// every control (Button, CommandPaletteTrigger, and later Input/Select/...): 36px
// whatever size is asked for, so controls in one row line up. Change a height here,
// nowhere else - this used to also be privately redefined inside button.tsx with a
// slightly different shape (`icon` as a ready-made className string vs `iconSize` as a
// raw number for a caller sizing its own lucide icon directly); merged into this one
// canonical export (2026-12-02 component-quality review) so the two never drift.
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
