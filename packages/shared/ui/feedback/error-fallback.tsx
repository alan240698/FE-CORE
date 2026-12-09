"use client";

import { Button } from "../atoms/button";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

/**
 * A message, plus an optional retry button. Texts come from the caller's catalog; a
 * retry without a label is a type error, so no hardcoded fallback can slip in.
 */
export type ErrorFallbackProps =
  | {
      /** Error message displayed to the user. */
      title: string;
      /** No retry (e.g. a not-found page). */
      reset?: undefined;
      retryLabel?: undefined;
    }
  | {
      title: string;
      /** Next.js App Router error boundary reset callback. */
      reset: () => void;
      /** Retry button label. */
      retryLabel: string;
    };

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export function ErrorFallback({ reset, title, retryLabel }: ErrorFallbackProps) {
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-md p-16">
      <p className="text-neutral-900">{title}</p>

      {reset ? <Button onClick={reset}>{retryLabel}</Button> : null}
    </div>
  );
}
