import type React from "react";
import { cn } from "../utils/cn";
import { CONTROL_SIZE } from "../utils/control-size";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// -----------------------------------------------------------------------------
// Constants & Types
// -----------------------------------------------------------------------------

export const BUTTON_VARIANTS = [
  "primary",
  "secondary",
  "outline",
  "subtle",
  "ghost",
  "neutral-flat",
] as const;

export const BUTTON_SIZES = ["sm", "md", "lg"] as const;

export const BUTTON_TONES = ["default", "success", "warning", "error"] as const;

export type ButtonVariant = (typeof BUTTON_VARIANTS)[number];
export type ButtonSize = (typeof BUTTON_SIZES)[number];
export type ButtonTone = (typeof BUTTON_TONES)[number];

// -----------------------------------------------------------------------------
// Props
// -----------------------------------------------------------------------------

export interface ButtonOwnProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** A semantic override on top of `variant`, e.g. a destructive ghost button. */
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

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const buttonVariants = {
  // Raised, in plain ink: a light line on top, a small drop shadow; it sinks a pixel when pressed.
  primary:
    "border border-primary bg-primary text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px hover:border-primary-hover hover:bg-primary-hover active:translate-y-px active:bg-primary-active active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)]",
  secondary: "bg-secondary text-white hover:bg-secondary-hover active:bg-secondary-active",
  outline: "ui-btn-outline",
  subtle:
    "border border-line bg-surface-input text-neutral-900 shadow-xs hover:bg-neutral-50 active:bg-neutral-100",
  ghost: "bg-transparent text-primary shadow-none hover:bg-neutral-100",
  "neutral-flat": "bg-neutral-100 font-normal text-neutral-900 shadow-none hover:bg-neutral-200",
} satisfies Record<ButtonVariant, string>;

// `sm` and `md` share the same control height by design.
// Their icon-only dimensions and icon sizes can still differ.
const buttonSizes = {
  sm: `${CONTROL_SIZE.sm.height} ${CONTROL_SIZE.sm.paddingX} py-xs ${CONTROL_SIZE.sm.text}`,
  md: `${CONTROL_SIZE.md.height} ${CONTROL_SIZE.md.paddingX} py-xs ${CONTROL_SIZE.md.text}`,
  lg: `${CONTROL_SIZE.lg.height} ${CONTROL_SIZE.lg.paddingX} py-md ${CONTROL_SIZE.lg.text}`,
} satisfies Record<ButtonSize, string>;

const iconOnlySizes = {
  sm: CONTROL_SIZE.sm.square,
  md: CONTROL_SIZE.md.square,
  lg: CONTROL_SIZE.lg.square,
} satisfies Record<ButtonSize, string>;

const buttonTones = {
  success:
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px active:translate-y-px active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)] border-success bg-success text-white hover:bg-success/90 active:bg-success/80",
  warning:
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px active:translate-y-px active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)] border-warning bg-warning text-white hover:bg-warning/90 active:bg-warning/80",
  error:
    "shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.25)] transition-all hover:-translate-y-px active:translate-y-px active:shadow-[inset_0_1px_3px_rgb(0_0_0/0.3)] border-error bg-error text-white hover:bg-error/90 active:bg-error/80",
} satisfies Record<Exclude<ButtonTone, "default">, string>;

// Quiet variants stay quiet when using the error tone.
// A plain type annotation (not `satisfies`) - `satisfies` keeps the narrower object
// literal's own 2-key type, which then can't be safely indexed by the full
// `ButtonVariant` union below (a real TS7053 "implicitly any" error `satisfies` alone
// doesn't catch, since it only checks assignability, it doesn't widen the type).
const errorToneByVariant: Partial<Record<ButtonVariant, string>> = {
  ghost: "bg-transparent text-error shadow-none hover:bg-error/5",
  outline: "border border-error/20 bg-surface-input text-error hover:bg-error/5",
};

// -----------------------------------------------------------------------------
// Tone Mapping
// -----------------------------------------------------------------------------

type ButtonToneResolver = (variant: ButtonVariant) => string;

const buttonToneStyles = {
  default: (variant) => buttonVariants[variant],
  success: () => buttonTones.success,
  warning: () => buttonTones.warning,
  error: (variant) => errorToneByVariant[variant] ?? buttonTones.error,
} satisfies Record<ButtonTone, ButtonToneResolver>;

// -----------------------------------------------------------------------------
// Internal Components
// -----------------------------------------------------------------------------

interface ButtonIconProps {
  children: React.ReactNode;
  size: ButtonSize;
}

function ButtonIcon({ children, size }: ButtonIconProps) {
  return (
    <span className={cn("inline-flex shrink-0 items-center", CONTROL_SIZE[size].icon)}>
      {children}
    </span>
  );
}

function ButtonSpinner() {
  // The animation lives on a wrapper, not the <svg> itself - animating an <svg>
  // element directly isn't reliably hardware-accelerated across browsers, a wrapper
  // always is.
  return (
    <span className="inline-flex h-4 w-4 animate-spin">
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" aria-hidden="true">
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
    </span>
  );
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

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
          "inline-flex items-center justify-center rounded-control leading-none",
          !iconOnly && "gap-sm",
          "font-normal transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          isDisabled && "pointer-events-none opacity-50",
          buttonToneStyles[tone](variant),
          iconOnly ? iconOnlySizes[size] : buttonSizes[size],
          fullWidth && "w-full",
          className,
        )}
        // Default to button so it does not submit a form accidentally.
        // An explicit type passed by the caller can override this via props.
        type={isNativeButton ? "button" : undefined}
        disabled={isNativeButton ? isDisabled : undefined}
        aria-disabled={isDisabled}
        aria-busy={loading}
        tabIndex={isDisabled && !isNativeButton ? -1 : undefined}
        {...props}
      >
        {loading ? (
          <>
            <ButtonSpinner />
            {/* Keep the accessible name while the loading indicator is visible. */}
            <span className="sr-only">{children}</span>
          </>
        ) : (
          <>
            {icon && <ButtonIcon size={size}>{icon}</ButtonIcon>}
            {children}
            {iconRight && <ButtonIcon size={size}>{iconRight}</ButtonIcon>}
          </>
        )}
      </Component>
    );
  },
);

Button.displayName = "Button";
