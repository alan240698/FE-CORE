import { forwardRef } from "react";
import type { HTMLAttributes } from "react";
import { cn } from "../utils/cn";
import { Typography } from "./typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01) - re-added after an
// earlier pass deleted it for having 0 real consumer (rule-of-2, see
// packages/shared/index.ts's own comment on that). First real consumer: ShellSidebar's
// line between sections.

export type DividerOrientation = "horizontal" | "vertical";
export type DividerVariant = "solid" | "dashed" | "dotted";

export interface DividerProps extends HTMLAttributes<HTMLHRElement> {
  orientation?: DividerOrientation;
  variant?: DividerVariant;
  /** A short label centred on the line (horizontal only), such as "OR". */
  label?: string;
}

const dividerVariants: Record<DividerVariant, string> = {
  solid: "border-solid",
  dashed: "border-dashed",
  dotted: "border-dotted",
};

export const Divider = forwardRef<HTMLHRElement, DividerProps>(
  ({ orientation = "horizontal", variant = "solid", label, className, ...props }, ref) => {
    if (label && orientation === "horizontal") {
      return (
        <div
          className={cn("flex items-center gap-md", className)}
          role="separator"
          aria-label={label}
        >
          <hr
            ref={ref}
            className={cn("flex-1 border-neutral-200", dividerVariants[variant], "border-t")}
            {...props}
          />
          <Typography variant="small" tone="muted">
            {label}
          </Typography>
          <hr className={cn("flex-1 border-neutral-200", dividerVariants[variant], "border-t")} />
        </div>
      );
    }

    return (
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
    );
  },
);

Divider.displayName = "Divider";
