import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// -----------------------------------------------------------------------------
// Constants & Types
// -----------------------------------------------------------------------------

export const BOX_DISPLAYS = [
  "block",
  "inline-block",
  "flex",
  "inline-flex",
  "grid",
  "inline-grid",
] as const;

export const BOX_PADDINGS = ["none", "xs", "sm", "md", "lg", "xl", "2xl"] as const;

export const BOX_RADII = ["none", "xs", "sm", "md", "lg", "xl", "2xl", "3xl", "full"] as const;

export const BOX_SHADOWS = ["none", "sm", "md", "lg", "xl"] as const;

export const BOX_BACKGROUNDS = [
  "transparent",
  "white",
  "neutral-50",
  "neutral-100",
  "neutral-900",
  "primary",
] as const;

export const BOX_BORDER_COLORS = ["none", "neutral-200", "neutral-300", "primary"] as const;

export const BOX_BORDER_WIDTHS = ["none", "1", "2"] as const;

export type BoxDisplay = (typeof BOX_DISPLAYS)[number];
export type BoxPadding = (typeof BOX_PADDINGS)[number];
export type BoxRadius = (typeof BOX_RADII)[number];
export type BoxShadow = (typeof BOX_SHADOWS)[number];
export type BoxBackground = (typeof BOX_BACKGROUNDS)[number];
export type BoxBorderColor = (typeof BOX_BORDER_COLORS)[number];
export type BoxBorderWidth = (typeof BOX_BORDER_WIDTHS)[number];

// -----------------------------------------------------------------------------
// Props
// -----------------------------------------------------------------------------

export interface BoxOwnProps {
  display?: BoxDisplay;
  padding?: BoxPadding;
  paddingX?: BoxPadding;
  paddingY?: BoxPadding;
  radius?: BoxRadius;
  shadow?: BoxShadow;
  background?: BoxBackground;
  borderColor?: BoxBorderColor;
  borderWidth?: BoxBorderWidth;
}

export type BoxProps<C extends React.ElementType = "div"> = PolymorphicComponentPropWithRef<
  C,
  BoxOwnProps
>;

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const displayStyles = {
  block: "block",
  "inline-block": "inline-block",
  flex: "flex",
  "inline-flex": "inline-flex",
  grid: "grid",
  "inline-grid": "inline-grid",
} satisfies Record<BoxDisplay, string>;

const paddingStyles = {
  none: "",
  xs: "p-xs",
  sm: "p-sm",
  md: "p-md",
  lg: "p-lg",
  xl: "p-xl",
  "2xl": "p-2xl",
} satisfies Record<BoxPadding, string>;

const paddingXStyles = {
  none: "",
  xs: "px-xs",
  sm: "px-sm",
  md: "px-md",
  lg: "px-lg",
  xl: "px-xl",
  "2xl": "px-2xl",
} satisfies Record<BoxPadding, string>;

const paddingYStyles = {
  none: "",
  xs: "py-xs",
  sm: "py-sm",
  md: "py-md",
  lg: "py-lg",
  xl: "py-xl",
  "2xl": "py-2xl",
} satisfies Record<BoxPadding, string>;

const radiusStyles = {
  none: "rounded-none",
  xs: "rounded-xs",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
  full: "rounded-full",
} satisfies Record<BoxRadius, string>;

const shadowStyles = {
  none: "",
  sm: "shadow-sm",
  md: "shadow-md",
  lg: "shadow-lg",
  xl: "shadow-xl",
} satisfies Record<BoxShadow, string>;

const backgroundStyles = {
  transparent: "bg-transparent",
  white: "bg-surface-card",
  "neutral-50": "bg-neutral-50",
  "neutral-100": "bg-neutral-100",
  "neutral-900": "bg-neutral-900",
  primary: "bg-primary",
} satisfies Record<BoxBackground, string>;

const borderColorStyles = {
  none: "",
  "neutral-200": "border-neutral-200",
  "neutral-300": "border-neutral-300",
  primary: "border-primary",
} satisfies Record<BoxBorderColor, string>;

const borderWidthStyles = {
  none: "border-0",
  "1": "border",
  "2": "border-2",
} satisfies Record<BoxBorderWidth, string>;

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export const Box = forwardPolymorphicRef<"div", BoxOwnProps>(
  <C extends React.ElementType = "div">(
    {
      as,
      display,
      padding,
      paddingX,
      paddingY,
      radius,
      shadow,
      background,
      borderColor,
      borderWidth,
      className,
      children,
      ...props
    }: BoxProps<C>,
    ref: PolymorphicRef<C>,
  ) => {
    const Component: React.ElementType = as ?? "div";

    return (
      <Component
        ref={ref}
        className={cn(
          display && displayStyles[display],
          padding && paddingStyles[padding],
          paddingX && paddingXStyles[paddingX],
          paddingY && paddingYStyles[paddingY],
          radius && radiusStyles[radius],
          shadow && shadowStyles[shadow],
          background && backgroundStyles[background],
          borderWidth && borderWidthStyles[borderWidth],
          borderColor && borderColorStyles[borderColor],
          className,
        )}
        {...props}
      >
        {children}
      </Component>
    );
  },
);

Box.displayName = "Box";
