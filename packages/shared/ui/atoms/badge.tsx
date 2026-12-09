import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";
import { uiTransitionColors } from "../utils/ui-surface";

// -----------------------------------------------------------------------------
// Constants & Types
// -----------------------------------------------------------------------------

export const BADGE_VARIANTS = ["solid", "outline", "soft"] as const;

export const BADGE_TONES = [
  "default",
  "primary",
  "secondary",
  "success",
  "warning",
  "error",
  "info",
  "progress",
  "neutral",
] as const;

export const BADGE_SHAPES = ["square", "rounded", "pill"] as const;

export const BADGE_SIZES = ["sm", "md", "lg"] as const;

export type BadgeVariant = (typeof BADGE_VARIANTS)[number];
export type BadgeTone = (typeof BADGE_TONES)[number];
export type BadgeShape = (typeof BADGE_SHAPES)[number];
export type BadgeSize = (typeof BADGE_SIZES)[number];

// -----------------------------------------------------------------------------
// Props
// -----------------------------------------------------------------------------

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

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const badgeVariantBase = {
  solid: "font-medium text-on-accent",
  outline: "border-2 bg-transparent",
  soft: "",
} satisfies Record<BadgeVariant, string>;

const badgeVariants = {
  solid: {
    default: "bg-neutral-900",
    primary: "bg-primary",
    secondary: "bg-secondary",
    success: "bg-success",
    warning: "bg-warning",
    error: "bg-error",
    info: "bg-info",
    progress: "bg-progress",
    neutral: "bg-neutral-500",
  },
  outline: {
    default: "border-neutral-900 text-neutral-900",
    primary: "border-primary text-primary",
    secondary: "border-secondary text-secondary",
    success: "border-success text-success",
    warning: "border-warning text-warning",
    error: "border-error text-error",
    info: "border-info text-info",
    progress: "border-progress text-progress",
    neutral: "border-neutral-500 text-neutral-600",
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
} satisfies Record<BadgeVariant, Record<BadgeTone, string>>;

const badgeShapes = {
  square: "",
  rounded: "rounded-md",
  pill: "rounded-full",
} satisfies Record<BadgeShape, string>;

const badgeSizes = {
  sm: "px-sm py-xs text-xs",
  md: "px-sm py-xs text-sm",
  lg: "px-md py-sm text-base",
} satisfies Record<BadgeSize, string>;

const dotSizes = {
  sm: "h-1.5 w-1.5",
  md: "h-2 w-2",
  lg: "h-2.5 w-2.5",
} satisfies Record<BadgeSize, string>;

const dotColors = {
  solid: "bg-on-accent",
  outline: "bg-current",
  soft: "bg-current",
} satisfies Record<BadgeVariant, string>;

// -----------------------------------------------------------------------------
// Internal Components
// -----------------------------------------------------------------------------

interface BadgeDotProps {
  size: BadgeSize;
  variant: BadgeVariant;
}

function BadgeDot({ size, variant }: BadgeDotProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block shrink-0 rounded-full", dotSizes[size], dotColors[variant])}
    />
  );
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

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
          uiTransitionColors,
          badgeVariantBase[variant],
          badgeVariants[variant][tone],
          badgeSizes[size],
          badgeShapes[shape],
          className,
        )}
        {...props}
      >
        {dot && <BadgeDot size={size} variant={variant} />}
        {children}
      </Component>
    );
  },
);

Badge.displayName = "Badge";
