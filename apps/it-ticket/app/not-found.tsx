import { getRequestLocale } from "@archetype/core/server";
import { ErrorFallback } from "@archetype/shared";
import { pickMessages } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// Next.js App Router's not-found convention (app/not-found.tsx) - see
// apps/shell/app/not-found.tsx's doc comment for the full rationale (same finding,
// both apps fixed together since neither had one).
export default async function NotFound() {
  const locale = await getRequestLocale();
  const t = pickMessages(locale, { en, vi });

  return <ErrorFallback title={t.notFoundTitle} />;
}
