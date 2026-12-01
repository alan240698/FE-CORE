import React from "react";
import { cn } from "./cn";

// Ported from the Archetype Group Design System mockup (/home/luong/new-intranet-mockup,
// 2026-12-01). Not polymorphic (always an <hr>) - a divider is never anything else.

export interface DividerProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: "horizontal" | "vertical";
  variant?: "solid" | "dashed" | "dotted";
}

const dividerVariants: Record<NonNullable<DividerProps["variant"]>, string> = {
  solid: "border-solid",
  dashed: "border-dashed",
  dotted: "border-dotted",
};

export const Divider = React.forwardRef<HTMLHRElement, DividerProps>(
  ({ orientation = "horizontal", variant = "solid", className, ...props }, ref) => (
    <hr
      ref={ref}
      role="separator"
      aria-orientation={orientation}
      className={cn(
        "border-neutral-200",
        dividerVariants[variant],
        orientation === "horizontal" ? "w-full border-t" : "h-full border-l",
        className,
      )}
      {...props}
    />
  ),
);

Divider.displayName = "Divider";
