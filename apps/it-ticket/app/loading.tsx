import { getRequestLocale } from "@archetype/core/server";
import { pickMessages } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

/**
 * Shown while page.tsx (and its `serverFetch()`) resolves. The route is dynamic and
 * serverFetch has no timeout yet, so a slow backend would otherwise show nothing.
 * `getRequestLocale()` is only a header read, so it adds no delay.
 */
export default async function Loading() {
  const locale = await getRequestLocale();
  const t = pickMessages(locale, { en, vi });

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-16">
      <p role="status">{t.pageLoading}</p>
    </main>
  );
}
