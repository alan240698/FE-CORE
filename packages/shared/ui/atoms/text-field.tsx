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
  input: "w-full text-neutral-900 placeholder:text-neutral-400",
  // `.ui-control` removes the browser's focus outline without a replacement - a text
  // input needs a VISIBLE focus state (WCAG 2.4.7), so it gets its own here.
  focus: "focus:border-primary focus:ring-2 focus:ring-primary/20",
  invalid: "border-error focus:border-error focus:ring-error/20",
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
  /** Error text under the input; also marks the input `aria-invalid`. */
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
 * A labeled single-line text input - label, input, and a hint or error message, wired
 * together for assistive tech (`htmlFor`, `aria-describedby`, `aria-invalid`). Every
 * other input attribute (`type`, `name`, `autoComplete`, `required`, `value`/
 * `onChange`, ...) passes straight through to the `<input>`.
 */
export function TextField({
  label,
  hint,
  error,
  size = "md",
  className,
  id,
  ref,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  const control = CONTROL_SIZE[size];

  return (
    <Box className={cn(TEXT_FIELD_STYLES.root, className)}>
      <Typography as="label" htmlFor={inputId} size="sm" weight="medium">
        {label}
      </Typography>

      <input
        {...inputProps}
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className={cn(
          uiControl,
          uiTransitionColors,
          control.height,
          control.paddingX,
          control.text,
          TEXT_FIELD_STYLES.input,
          TEXT_FIELD_STYLES.focus,
          error && TEXT_FIELD_STYLES.invalid,
        )}
      />

      {message ? (
        <Typography id={messageId} size="xs" tone={error ? "error" : "muted"}>
          {message}
        </Typography>
      ) : null}
    </Box>
  );
}
