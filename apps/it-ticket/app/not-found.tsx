import { cookies } from "next/headers";
import { ErrorFallback } from "@archetype/shared";
import { LOCALE_COOKIE_NAME, pickMessages } from "@archetype/i18n";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

// Next.js App Router's not-found convention (app/not-found.tsx) - see
// apps/shell/app/not-found.tsx's doc comment for the full rationale (same finding,
// both apps fixed together since neither had one).
export default async function NotFound() {
  const locale = (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
  const t = pickMessages(locale, { en, vi });

  return <ErrorFallback title={t.notFoundTitle} />;
}
