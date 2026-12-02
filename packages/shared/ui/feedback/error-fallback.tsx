"use client";

import { Button } from "../atoms/button";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface ErrorFallbackProps {
  /**
   * Next.js App Router error boundary reset callback.
   * Omit when rendering a not-found state.
   */
  reset?: () => void;

  /** Error message displayed to the user. */
  title: string;

  /** Retry button label. */
  retryLabel?: string;
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export function ErrorFallback({ reset, title, retryLabel = "Thử lại" }: ErrorFallbackProps) {
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 p-16">
      <p className="text-neutral-900">{title}</p>

      {reset ? <Button onClick={reset}>{retryLabel}</Button> : null}
    </div>
  );
}
