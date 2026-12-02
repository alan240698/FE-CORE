import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// Ported from the Archetype Group Design System mockup (/home/luong/new-intranet-mockup,
// 2026-12-01) - a generic, polymorphic (`as`) element with token-driven spacing/radius/
// shadow/border/background props, instead of each call site spelling out the same
// Tailwind utility classes by hand.

export type BoxDisplay = "block" | "inline-block" | "flex" | "inline-flex" | "grid" | "inline-grid";
export type BoxPadding = "none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
export type BoxRadius = "none" | "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full";
export type BoxShadow = "none" | "sm" | "md" | "lg" | "xl";

export interface BoxOwnProps {
  display?: BoxDisplay;
  padding?: BoxPadding;
  paddingX?: BoxPadding;
  paddingY?: BoxPadding;
  radius?: BoxRadius;
  shadow?: BoxShadow;
  background?: "transparent" | "white" | "neutral-50" | "neutral-100" | "neutral-900" | "primary";
  borderColor?: "none" | "neutral-200" | "neutral-300" | "primary";
  borderWidth?: "none" | "1" | "2";
}

export type BoxProps<C extends React.ElementType = "div"> = PolymorphicComponentPropWithRef<
  C,
  BoxOwnProps
>;

const displayStyles: Record<BoxDisplay, string> = {
  block: "block",
  "inline-block": "inline-block",
  flex: "flex",
  "inline-flex": "inline-flex",
  grid: "grid",
  "inline-grid": "inline-grid",
};

const paddingStyles: Record<BoxPadding, string> = {
  none: "",
  xs: "p-xs",
  sm: "p-sm",
  md: "p-md",
  lg: "p-lg",
  xl: "p-xl",
  "2xl": "p-2xl",
};
const paddingXStyles: Record<BoxPadding, string> = {
  none: "",
  xs: "px-xs",
  sm: "px-sm",
  md: "px-md",
  lg: "px-lg",
  xl: "px-xl",
  "2xl": "px-2xl",
};
const paddingYStyles: Record<BoxPadding, string> = {
  none: "",
  xs: "py-xs",
  sm: "py-sm",
  md: "py-md",
  lg: "py-lg",
  xl: "py-xl",
  "2xl": "py-2xl",
};

const radiusStyles: Record<BoxRadius, string> = {
  none: "rounded-none",
  xs: "rounded-xs",
  sm: "rounded-sm",
  md: "rounded-md",
  lg: "rounded-lg",
  xl: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
  full: "rounded-full",
};

const shadowStyles: Record<BoxShadow, string> = {
  none: "",
  sm: "shadow-sm",
  md: "shadow-md",
  lg: "shadow-lg",
  xl: "shadow-xl",
};

const backgroundStyles: Record<NonNullable<BoxOwnProps["background"]>, string> = {
  transparent: "bg-transparent",
  white: "bg-surface-card",
  "neutral-50": "bg-neutral-50",
  "neutral-100": "bg-neutral-100",
  "neutral-900": "bg-neutral-900",
  primary: "bg-primary",
};

const borderColorStyles: Record<NonNullable<BoxOwnProps["borderColor"]>, string> = {
  none: "",
  "neutral-200": "border-neutral-200",
  "neutral-300": "border-neutral-300",
  primary: "border-primary",
};

const borderWidthStyles: Record<NonNullable<BoxOwnProps["borderWidth"]>, string> = {
  none: "border-0",
  "1": "border",
  "2": "border-2",
};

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
