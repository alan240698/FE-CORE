import type React from "react";
import { cn } from "../utils/cn";
import { CONTROL_SIZE } from "../utils/control-size";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";
import { uiFocusRing, uiTransitionColors } from "../utils/ui-surface";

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

interface ButtonBaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** A semantic override on top of `variant`, e.g. a destructive ghost button. */
  tone?: ButtonTone;
  disabled?: boolean;
  /** Shows a spinner, disables the button and marks it `aria-busy`. */
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
}

/** An icon-only button has no text, so an accessible name is a type error to omit. */
type ButtonLabelProps =
  | { iconOnly?: false }
  | { iconOnly: true; "aria-label": string }
  | { iconOnly: true; "aria-labelledby": string };

export type ButtonOwnProps = ButtonBaseProps & ButtonLabelProps;

export type ButtonProps<C extends React.ElementType = "button"> = PolymorphicComponentPropWithRef<
  C,
  ButtonOwnProps
>;

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

// A filled, raised button: lifts on hover, sinks a pixel when pressed.
const RAISED_STYLES =
  "border text-on-accent shadow-raised transition-all hover:-translate-y-px active:translate-y-px active:shadow-pressed";

const buttonVariants = {
  primary: `${RAISED_STYLES} border-primary bg-primary hover:border-primary-hover hover:bg-primary-hover active:bg-primary-active`,
  secondary: "bg-secondary text-on-accent hover:bg-secondary-hover active:bg-secondary-active",
  outline: "ui-btn-outline",
  subtle:
    "border border-line bg-surface-input text-neutral-900 shadow-xs hover:bg-neutral-50 active:bg-neutral-100",
  ghost: "bg-transparent text-primary shadow-none hover:bg-neutral-100",
  "neutral-flat": "bg-neutral-100 font-normal text-neutral-900 shadow-none hover:bg-neutral-200",
} satisfies Record<ButtonVariant, string>;

// `sm` and `md` share a control height by design; icon-only sizes still differ.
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
  success: `${RAISED_STYLES} border-success bg-success hover:bg-success/90 active:bg-success`,
  warning: `${RAISED_STYLES} border-warning bg-warning hover:bg-warning/90 active:bg-warning`,
  error: `${RAISED_STYLES} border-error bg-error hover:bg-error/90 active:bg-error`,
} satisfies Record<Exclude<ButtonTone, "default">, string>;

// Quiet variants stay quiet in the error tone.
// Annotated, not `satisfies`: `satisfies` keeps the narrow 2-key type, which can't be
// indexed by the full `ButtonVariant` union (TS7053).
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
  // Animate a wrapper, not the <svg>: <svg> animation isn't reliably GPU-accelerated.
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
          "font-normal",
          uiTransitionColors,
          uiFocusRing,
          isDisabled && "pointer-events-none opacity-50",
          buttonToneStyles[tone](variant),
          iconOnly ? iconOnlySizes[size] : buttonSizes[size],
          fullWidth && "w-full",
          className,
        )}
        // Default to "button" so it never submits a form by accident; props can override.
        type={isNativeButton ? "button" : undefined}
        disabled={isNativeButton ? isDisabled : undefined}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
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
