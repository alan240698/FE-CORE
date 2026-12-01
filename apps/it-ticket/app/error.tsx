"use client";

import { ErrorFallback } from "@archetype/shared";
import { pickMessages, useLocale } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// Next.js App Router's error boundary convention (app/error.tsx) - see
// apps/shell/app/error.tsx's doc comment for the full rationale (same finding, both
// apps fixed together since neither had one).
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { locale } = useLocale();
  const t = pickMessages(locale, { en, vi });
  return <ErrorFallback reset={reset} title={t.errorTitle} retryLabel={t.errorRetry} />;
}
