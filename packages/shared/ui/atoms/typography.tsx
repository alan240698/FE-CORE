import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// Ported from the Archetype Group Design System mockup (/home/luong/new-intranet-mockup,
// 2026-12-01). `variant` picks a default element/size/weight (an `h1` renders an
// `<h1>` at the right size); `size`/`weight`/`tone` override it individually when the
// default combination isn't the one needed (e.g. an `<h2>`-level heading that must
// still be a real `<h1>` for a11y).

export type TypographyVariant =
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"
  | "body"
  | "lead"
  | "large"
  | "small"
  | "muted"
  | "caption"
  | "overline";

export type TypographySize = "xs" | "sm" | "base" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl";
export type TypographyWeight = "normal" | "medium" | "semibold" | "bold";
export type TypographyAlign = "left" | "center" | "right" | "justify";
export type TypographyTone =
  | "default"
  | "muted"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "inherit";

export interface TypographyOwnProps {
  variant?: TypographyVariant;
  size?: TypographySize;
  weight?: TypographyWeight;
  align?: TypographyAlign;
  /** `inherit` takes the colour of the parent (text inside a coloured chip or button). */
  tone?: TypographyTone;
  truncate?: boolean;
  italic?: boolean;
  /** Monospace face, for ids and codes. */
  mono?: boolean;
}

export type TypographyProps<C extends React.ElementType = "p"> = PolymorphicComponentPropWithRef<
  C,
  TypographyOwnProps
>;

const typographySizes: Record<TypographySize, string> = {
  xs: "text-xs",
  sm: "text-sm",
  base: "text-base",
  md: "text-base",
  lg: "text-lg",
  xl: "text-xl",
  "2xl": "text-2xl",
  "3xl": "text-3xl",
  "4xl": "text-4xl",
};

const typographyWeights: Record<TypographyWeight, string> = {
  normal: "font-normal",
  medium: "font-medium",
  semibold: "font-semibold",
  bold: "font-bold",
};

const typographyAligns: Record<TypographyAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
  justify: "text-justify",
};

const typographyTones: Record<TypographyTone, string> = {
  default: "text-neutral-900",
  muted: "text-neutral-600",
  primary: "text-primary",
  secondary: "text-secondary",
  success: "text-success",
  warning: "text-warning",
  error: "text-error",
  info: "text-info",
  inherit: "text-inherit",
};

interface VariantConfig {
  element: React.ElementType;
  size: TypographySize;
  weight: TypographyWeight;
  extraClasses: string;
}

const variantConfig: Record<TypographyVariant, VariantConfig> = {
  h1: { element: "h1", size: "lg", weight: "semibold", extraClasses: "" },
  h2: { element: "h2", size: "xl", weight: "semibold", extraClasses: "" },
  h3: { element: "h3", size: "lg", weight: "semibold", extraClasses: "" },
  h4: { element: "h4", size: "base", weight: "semibold", extraClasses: "" },
  h5: { element: "h5", size: "sm", weight: "semibold", extraClasses: "" },
  h6: { element: "h6", size: "sm", weight: "semibold", extraClasses: "" },
  body: { element: "p", size: "base", weight: "normal", extraClasses: "leading-normal" },
  lead: { element: "p", size: "lg", weight: "normal", extraClasses: "leading-relaxed" },
  large: { element: "p", size: "lg", weight: "normal", extraClasses: "" },
  small: { element: "p", size: "sm", weight: "normal", extraClasses: "" },
  muted: { element: "p", size: "sm", weight: "normal", extraClasses: "text-neutral-600" },
  caption: { element: "p", size: "sm", weight: "normal", extraClasses: "leading-snug" },
  overline: { element: "p", size: "xs", weight: "medium", extraClasses: "uppercase tracking-wide" },
};

export const Typography = forwardPolymorphicRef<"p", TypographyOwnProps>(
  <C extends React.ElementType = "p">(
    {
      as,
      variant = "body",
      size,
      weight,
      align,
      tone = "default",
      truncate = false,
      italic = false,
      mono = false,
      className,
      children,
      ...props
    }: TypographyProps<C>,
    ref: PolymorphicRef<C>,
  ) => {
    const config = variantConfig[variant];
    const Component: React.ElementType = as ?? config.element;
    const effectiveSize = size ?? config.size;
    const effectiveWeight = weight ?? config.weight;
    const isDisplayWeight = (effectiveWeight === "semibold" || effectiveWeight === "bold") && !mono;

    return (
      <Component
        ref={ref}
        className={cn(
          "transition-colors duration-200",
          config.extraClasses,
          typographySizes[effectiveSize],
          typographyWeights[effectiveWeight],
          isDisplayWeight && "font-display",
          align && typographyAligns[align],
          // The muted variant owns its colour, so a tone is not applied on top of it.
          variant !== "muted" && typographyTones[tone],
          truncate && "truncate",
          italic && "italic",
          mono && "font-mono",
          className,
        )}
        {...props}
      >
        {children}
      </Component>
    );
  },
);

Typography.displayName = "Typography";
