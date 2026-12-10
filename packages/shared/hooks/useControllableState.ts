"use client";

import { useCallback, useState } from "react";

export interface UseControllableStateOptions<T> {
  /** Controlled value; when not `undefined`, the hook keeps no state of its own. */
  value?: T;
  /** Initial value when uncontrolled. Ignored once `value` is provided. */
  defaultValue: T;
  /** Called on every change, controlled or not. */
  onChange?: (value: T) => void;
}

/**
 * Controlled/uncontrolled state for a UI primitive (a Dialog's `open`, an Accordion's
 * `value`), same shape as Radix's `useControllableState`. Reuse it; don't write a variant.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useControllableState<T>({
  value: controlledValue,
  defaultValue,
  onChange,
}: UseControllableStateOptions<T>): [T, (value: T) => void] {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : uncontrolledValue;

  const setValue = useCallback(
    (next: T) => {
      if (!isControlled) setUncontrolledValue(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );

  return [value, setValue];
}
