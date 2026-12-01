import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01) - first real
// consumer: NewTabDialog's "Planned" badge and ShellSidebar's count badge.

export type BadgeVariant = "solid" | "outline" | "soft";
export type BadgeTone =
  | "default"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "progress"
  | "neutral";
export type BadgeShape = "square" | "rounded" | "pill";
export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeOwnProps {
  variant?: BadgeVariant;
  tone?: BadgeTone;
  shape?: BadgeShape;
  size?: BadgeSize;
  /** A small dot before the label, in the badge's own colour. */
  dot?: boolean;
}

export type BadgeProps<C extends React.ElementType = "span"> = PolymorphicComponentPropWithRef<
  C,
  BadgeOwnProps
>;

const badgeVariants: Record<BadgeVariant, Record<BadgeTone, string>> = {
  solid: {
    default: "bg-neutral-900 text-white",
    primary: "bg-primary text-white",
    secondary: "bg-secondary text-white",
    success: "bg-success text-white",
    warning: "bg-warning text-white",
    error: "bg-error text-white",
    info: "bg-info text-white",
    progress: "bg-progress text-white",
    neutral: "bg-neutral-500 text-white",
  },
  outline: {
    default: "border-2 border-neutral-900 text-neutral-900 bg-transparent",
    primary: "border-2 border-primary text-primary bg-transparent",
    secondary: "border-2 border-secondary text-secondary bg-transparent",
    success: "border-2 border-success text-success bg-transparent",
    warning: "border-2 border-warning text-warning bg-transparent",
    error: "border-2 border-error text-error bg-transparent",
    info: "border-2 border-info text-info bg-transparent",
    progress: "border-2 border-progress text-progress bg-transparent",
    neutral: "border-2 border-neutral-500 text-neutral-600 bg-transparent",
  },
  soft: {
    default: "bg-neutral-100 text-neutral-900",
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/10 text-secondary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    error: "bg-error/10 text-error",
    info: "bg-info/10 text-info",
    progress: "bg-progress/10 text-progress",
    neutral: "bg-neutral-100 text-neutral-600",
  },
};

const badgeShapes: Record<BadgeShape, string> = {
  square: "",
  rounded: "rounded-md",
  pill: "rounded-full",
};

const badgeSizes: Record<BadgeSize, string> = {
  sm: "px-sm py-xs text-xs",
  md: "px-sm py-xs text-sm",
  lg: "px-md py-sm text-base",
};

const dotSizes: Record<BadgeSize, string> = {
  sm: "h-1.5 w-1.5",
  md: "h-2 w-2",
  lg: "h-2.5 w-2.5",
};

export const Badge = forwardPolymorphicRef<"span", BadgeOwnProps>(
  <C extends React.ElementType = "span">(
    {
      as,
      variant = "soft",
      tone = "default",
      shape = "square",
      size = "md",
      dot = false,
      className,
      children,
      ...props
    }: BadgeProps<C>,
    ref: PolymorphicRef<C>,
  ) => {
    const Component: React.ElementType = as ?? "span";

    return (
      <Component
        ref={ref}
        className={cn(
          "inline-flex items-center gap-xs",
          "transition-[color,background-color,border-color] duration-200",
          badgeVariants[variant][tone],
          variant === "solid" && "font-medium",
          badgeSizes[size],
          badgeShapes[shape],
          className,
        )}
        {...props}
      >
        {dot ? (
          <span
            aria-hidden="true"
            className={cn(
              "inline-block shrink-0 rounded-full",
              dotSizes[size],
              variant === "solid" ? "bg-white" : "bg-current",
            )}
          />
        ) : null}
        {children}
      </Component>
    );
  },
);

Badge.displayName = "Badge";
