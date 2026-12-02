import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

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

const badgeVariants = {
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

// -----------------------------------------------------------------------------
// Internal Components
// -----------------------------------------------------------------------------

interface BadgeDotProps {
  size: BadgeSize;
  variant: BadgeVariant;
}

function BadgeDot({ size, variant }: BadgeDotProps) {
  const dotColors = {
    solid: "bg-white",
    outline: "bg-current",
    soft: "bg-current",
  } satisfies Record<BadgeVariant, string>;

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
          "transition-[color,background-color,border-color] duration-200",
          badgeVariants[variant][tone],
          variant === "solid" && "font-medium",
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
