import type { Metadata } from "next";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE_NAME, pickMessages } from "@archetype/i18n";
import { env } from "../env";
import { fontVariables } from "./fonts";
import { Providers } from "./providers";
import { en } from "./messages/en";
import { vi } from "./messages/vi";
import "./globals.css";

export const metadata: Metadata = {
  title: "Archetype Group Intranet",
  description: "Shell - host zone for every Archetype Group intranet module",
  // Internal, behind-auth dashboard - never meant to be search-indexed. This is
  // defense-in-depth (robots.txt below already disallows everything) in case a page
  // ever gets reached by a crawler through a misconfigured proxy/DNS, not a response to
  // any indexing incident that actually happened - see audit-seo-web-standards-2026-11-27.md.
  robots: { index: false, follow: false },
};

// Async Server Component - reads the locale cookie here (see @archetype/i18n's doc
// comment) so <html lang> and every Server Component under this tree (page.tsx,
// not-found.tsx) start in the right locale on the FIRST response, with no
// flash-of-wrong-language. The full layout (AppFrame, tabs, dialogs - all real client
// state now) is composed in `./providers.tsx`, a Client Component - see that file's
// own doc comment for why this can't be done directly here (same reasoning as
// apps/it-ticket/app/layout.tsx + providers.tsx).
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const rawLocale = (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = pickMessages(locale, { en, vi });

  return (
    <html lang={locale} className={`h-full antialiased ${fontVariables}`}>
      <body
        className="min-h-full flex flex-col"
        data-api-base={env.NEXT_PUBLIC_API_BASE_URL}
        // Browser extensions (e.g. ColorZilla) inject attributes into <body> before
        // hydration - not a real bug, just silences that false-positive warning.
        suppressHydrationWarning
      >
        <Providers locale={locale} messages={t}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
