import { useId } from "react";
import type { InputHTMLAttributes, Ref } from "react";
import { cn } from "../utils/cn";
import { CONTROL_SIZE } from "../utils/control-size";
import type { ControlSize } from "../utils/control-size";
import { uiControl, uiTransitionColors } from "../utils/ui-surface";
import { Box } from "./box";
import { Typography } from "./typography";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const TEXT_FIELD_STYLES = {
  root: "flex flex-col gap-1.5",
  // neutral-500, not 400: a placeholder is text and needs 4.5:1 on white.
  input: "w-full text-neutral-900 placeholder:text-neutral-500",
  // `.ui-control` drops the focus outline; a text input needs a visible one (WCAG 2.4.7).
  focus: "focus:border-primary focus:ring-2 focus:ring-primary/20",
  invalid: "border-error focus:border-error focus:ring-error/20",
  // Drawn by CSS so the label text stays just the label; the `/ ""` alt text keeps the
  // mark out of the accessible name (the input's `required` is announced instead).
  requiredMark: "after:ml-xs after:text-error after:content-['*'_/_'']",
} as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface TextFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "className"
> {
  /** Visible label, linked to the input (`<label htmlFor>`). */
  label: string;
  /** Helper text under the input; hidden while `error` is shown. */
  hint?: string;
  /** Error text under the input (shown instead of `hint`); also marks the input `aria-invalid`. */
  error?: string;
  size?: ControlSize;
  /** Applied to the wrapper (label + input + message), not the input itself. */
  className?: string;
  ref?: Ref<HTMLInputElement>;
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/**
 * Labeled text input with hint/error, wired for assistive tech (`htmlFor`,
 * `aria-describedby`, `aria-invalid`). Other attributes pass through to `<input>`.
 */
export function TextField({
  label,
  hint,
  error,
  size = "md",
  className,
  id,
  ref,
  required,
  "aria-describedby": describedBy,
  "aria-invalid": ariaInvalid,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  // An empty error must not hide the hint.
  const hasError = Boolean(error);
  const message = hasError ? error : hint;
  const control = CONTROL_SIZE[size];
  // Keep the caller's own description ids alongside the message's.
  const ariaDescribedBy =
    [describedBy, message ? messageId : undefined].filter(Boolean).join(" ") || undefined;

  return (
    <Box className={cn(TEXT_FIELD_STYLES.root, className)}>
      <Typography
        as="label"
        htmlFor={inputId}
        size="sm"
        weight="medium"
        className={required ? TEXT_FIELD_STYLES.requiredMark : undefined}
      >
        {label}
      </Typography>

      <input
        {...inputProps}
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={hasError ? true : ariaInvalid}
        aria-describedby={ariaDescribedBy}
        className={cn(
          uiControl,
          uiTransitionColors,
          control.height,
          control.paddingX,
          control.text,
          TEXT_FIELD_STYLES.input,
          TEXT_FIELD_STYLES.focus,
          hasError && TEXT_FIELD_STYLES.invalid,
        )}
      />

      {message ? (
        <Typography id={messageId} size="xs" tone={hasError ? "error" : "muted"}>
          {message}
        </Typography>
      ) : null}
    </Box>
  );
}
