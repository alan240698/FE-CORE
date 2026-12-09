"use client";

import { useEffect } from "react";
import { ErrorFallback } from "@archetype/shared";
import { useShellMessages } from "./messages/useShellMessages";

// App Router error boundary: a runtime error anywhere below shows a branded, retryable
// fallback. The error is logged (Next.js otherwise only shows it in development).
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useShellMessages();

  useEffect(() => {
    console.error("Unhandled error in the shell:", error);
  }, [error]);

  return <ErrorFallback reset={reset} title={t.errorTitle} retryLabel={t.errorRetry} />;
}
