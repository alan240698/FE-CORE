import { forwardRef } from "react";
import type { HTMLAttributes, Ref } from "react";
import { cn } from "../utils/cn";
import { Typography } from "./typography";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

export const DIVIDER_ORIENTATIONS = ["horizontal", "vertical"] as const;

export const DIVIDER_VARIANTS = ["solid", "dashed", "dotted"] as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type DividerOrientation = (typeof DIVIDER_ORIENTATIONS)[number];
export type DividerVariant = (typeof DIVIDER_VARIANTS)[number];

export interface DividerProps extends HTMLAttributes<HTMLHRElement> {
  orientation?: DividerOrientation;
  variant?: DividerVariant;
  /** A short label centred on the line (horizontal only), such as "OR". */
  label?: string;
}

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const dividerVariants = {
  solid: "border-solid",
  dashed: "border-dashed",
  dotted: "border-dotted",
} satisfies Record<DividerVariant, string>;

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export const Divider = forwardRef<HTMLHRElement | HTMLDivElement, DividerProps>(
  ({ orientation = "horizontal", variant = "solid", label, className, role, ...props }, ref) => {
    const hasLabel = Boolean(label && orientation === "horizontal");

    if (hasLabel) {
      return (
        <div
          ref={ref as Ref<HTMLDivElement>}
          className={cn("flex items-center gap-md", className)}
          role={role ?? "separator"}
          aria-label={label}
          aria-orientation="horizontal"
          {...props}
        >
          <hr
            aria-hidden="true"
            className={cn("flex-1 border-neutral-200 border-t", dividerVariants[variant])}
          />

          <Typography variant="small" tone="muted">
            {label}
          </Typography>

          <hr
            aria-hidden="true"
            className={cn("flex-1 border-neutral-200 border-t", dividerVariants[variant])}
          />
        </div>
      );
    }

    return (
      <hr
        ref={ref as Ref<HTMLHRElement>}
        role={role ?? "separator"}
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
