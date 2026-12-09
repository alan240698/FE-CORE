import { getRequestLocale } from "@archetype/core/server";
import { ErrorFallback } from "@archetype/shared";
import { pickMessages } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// Branded 404 in the request's locale. No `reset`: a missing route has nothing to retry.
export default async function NotFound() {
  const locale = await getRequestLocale();
  const t = pickMessages(locale, { en, vi });

  return <ErrorFallback title={t.notFoundTitle} />;
}
