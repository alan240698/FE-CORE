"use client";

import { Button } from "../atoms/button";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

/**
 * A message, plus a retry button when there is something to retry. Both texts come from
 * the caller's message catalog - a retry button without its label is a type error, so no
 * hardcoded fallback text can slip in.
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
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 p-16">
      <p className="text-neutral-900">{title}</p>

      {reset ? <Button onClick={reset}>{retryLabel}</Button> : null}
    </div>
  );
}
