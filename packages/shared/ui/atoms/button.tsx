import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// Ported from the Archetype Group Design System mockup (/home/luong/new-intranet-mockup,
// 2026-12-01), replacing the previous cva-based Button - shadcn/ui style: this file is
// the actual source, copied into the repo rather than installed from an npm package,
// so the team fully owns and can restyle it. Backward compatible with the only 2 real
// call sites that existed before this change (`variant="primary" size="md"` and the
// variant-less default) - verified by a real build/test run, not just by reading the
// diff.

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "subtle" | "ghost" | "neutral-flat";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonTone = "default" | "success" | "warning" | "error";

export interface ButtonOwnProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** A semantic override on top of `variant` - e.g. a `ghost` button that reads as a destructive action. */
  tone?: ButtonTone;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  /** No text, just `icon` - sized square, needs its own `aria-label`. */
  iconOnly?: boolean;
}

export type ButtonProps<C extends React.ElementType = "button"> = PolymorphicComponentPropWithRef<
  C,
  ButtonOwnProps
>;

// The one height of every control (Button, and later Input/Select/...): 36px whatever
// size is asked for, so controls in one row line up. `icon` sizes the svg a caller
// passes in; `square` sizes an iconOnly button.
const CONTROL_SIZE = {
  sm: {
    height: "h-9",
    square: "h-9 w-9 p-0",
    text: "text-sm",
    paddingX: "px-3",
    icon: "[&>svg]:h-3.5 [&>svg]:w-3.5",
  },
  md: {
    height: "h-9",
    square: "h-9 w-9 p-0",
    text: "text-sm",
    paddingX: "px-3",
    icon: "[&>svg]:h-4 [&>svg]:w-4",
  },
  lg: {
    height: "h-9",
    square: "h-9 w-9 p-0",
    text: "text-sm",
    paddingX: "px-3",
    icon: "[&>svg]:h-5 [&>svg]:w-5",
  },
} as const;

const buttonVariants: Record<ButtonVariant, string> = {
  // Raised, in plain ink: a light line on top, a small drop shadow; it sinks a pixel when pressed.
  primary:
    "border border-primary bg-primary text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px hover:border-primary-hover hover:bg-primary-hover active:translate-y-px active:bg-primary-active active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)]",
  secondary: "bg-secondary text-white hover:bg-secondary-hover active:bg-secondary-active",
  outline: "ui-btn-outline",
  subtle:
    "border border-line bg-surface-input text-neutral-900 shadow-xs hover:bg-neutral-50 active:bg-neutral-100",
  ghost: "bg-transparent text-primary shadow-none hover:bg-neutral-100",
  "neutral-flat": "bg-neutral-100 font-normal text-neutral-900 shadow-none hover:bg-neutral-200",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: `${CONTROL_SIZE.sm.height} ${CONTROL_SIZE.sm.paddingX} py-xs ${CONTROL_SIZE.sm.text}`,
  md: `${CONTROL_SIZE.md.height} ${CONTROL_SIZE.md.paddingX} py-xs ${CONTROL_SIZE.md.text}`,
  lg: `${CONTROL_SIZE.lg.height} ${CONTROL_SIZE.lg.paddingX} py-md ${CONTROL_SIZE.lg.text}`,
};

const iconOnlySizes: Record<ButtonSize, string> = {
  sm: CONTROL_SIZE.sm.square,
  md: CONTROL_SIZE.md.square,
  lg: CONTROL_SIZE.lg.square,
};

const buttonTones: Record<Exclude<ButtonTone, "default">, string> = {
  success:
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px active:translate-y-px active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)] border-success bg-success text-white hover:bg-success/90 active:bg-success/80",
  warning:
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px active:translate-y-px active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)] border-warning bg-warning text-white hover:bg-warning/90 active:bg-warning/80",
  error:
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px active:translate-y-px active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)] border-error bg-error text-white hover:bg-error/90 active:bg-error/80",
};

// The quiet variants stay quiet in the error tone.
const errorToneByVariant: Partial<Record<ButtonVariant, string>> = {
  ghost: "bg-transparent text-error shadow-none hover:bg-error/5",
  outline: "border border-error/20 bg-surface-input text-error hover:bg-error/5",
};

export const Button = forwardPolymorphicRef<"button", ButtonOwnProps>(
  <C extends React.ElementType = "button">(
    {
      as,
      variant = "primary",
      size = "md",
      tone = "default",
      disabled = false,
      loading = false,
      fullWidth = false,
      icon,
      iconRight,
      iconOnly = false,
      className,
      children,
      ...props
    }: ButtonProps<C>,
    ref: PolymorphicRef<C>,
  ) => {
    const Component: React.ElementType = as ?? "button";
    const isDisabled = disabled || loading;
    const isNativeButton = Component === "button";

    return (
      <Component
        ref={ref}
        className={cn(
          // leading-none: the text box is only as tall as the text, so it sits on the
          // same centre line as the icon.
          "inline-flex items-center justify-center rounded-control leading-none",
          iconOnly ? "" : "gap-sm",
          "font-normal transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          isDisabled && "pointer-events-none opacity-50",
          tone === "default" && buttonVariants[variant],
          (tone === "success" || tone === "warning") && buttonTones[tone],
          tone === "error" && (errorToneByVariant[variant] ?? buttonTones.error),
          iconOnly ? iconOnlySizes[size] : buttonSizes[size],
          fullWidth && "w-full",
          className,
        )}
        // A button inside a form must not submit it unless it says so (`type="submit"`).
        type={isNativeButton ? "button" : undefined}
        disabled={isNativeButton ? isDisabled : undefined}
        aria-disabled={isDisabled}
        aria-busy={loading}
        tabIndex={isDisabled && !isNativeButton ? -1 : undefined}
        {...props}
      >
        {loading ? (
          <>
            <svg
              className="h-4 w-4 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            {/* The label stays for assistive technology so the button keeps its name while it spins. */}
            <span className="sr-only">{children}</span>
          </>
        ) : (
          <>
            {icon ? (
              <span className={cn("inline-flex shrink-0 items-center", CONTROL_SIZE[size].icon)}>
                {icon}
              </span>
            ) : null}
            {children}
            {iconRight ? (
              <span className={cn("inline-flex shrink-0 items-center", CONTROL_SIZE[size].icon)}>
                {iconRight}
              </span>
            ) : null}
          </>
        )}
      </Component>
    );
  },
);

Button.displayName = "Button";
