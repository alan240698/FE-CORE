import { getRequestLocale } from "@archetype/core/server";
import { ErrorFallback } from "@archetype/shared";
import { pickMessages } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// Next.js App Router's not-found convention (app/not-found.tsx) - before this file
// existed, a bad URL fell through to Next.js's own unbranded default 404 ("404: This
// page could not be found.", English, no retry affordance) even though a real error.tsx
// already handled runtime exceptions with this same ErrorFallback - see
// audit-seo-web-standards-2026-11-27.md finding #2. No `reset` passed - a missing route
// has nothing to retry.
export default async function NotFound() {
  const locale = await getRequestLocale();
  const t = pickMessages(locale, { en, vi });

  return <ErrorFallback title={t.notFoundTitle} />;
}
