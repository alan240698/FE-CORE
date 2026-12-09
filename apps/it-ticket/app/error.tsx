"use client";

import { useEffect } from "react";
import { ErrorFallback } from "@archetype/shared";
import { pickMessages, useLocale } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// App Router error boundary: a runtime error anywhere below shows a branded, retryable
// fallback. The error is logged (Next.js otherwise only shows it in development).
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useLocale();
  const t = pickMessages(locale, { en, vi });

  useEffect(() => {
    console.error("Unhandled error in it-ticket:", error);
  }, [error]);

  return <ErrorFallback reset={reset} title={t.errorTitle} retryLabel={t.errorRetry} />;
}
