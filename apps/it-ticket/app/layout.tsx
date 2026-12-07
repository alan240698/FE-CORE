import type { Metadata } from "next";
import { getRequestLocale, getRequestTimeZone } from "@archetype/core/server";
import { DEFAULT_LOCALE, isLocale, pickMessages } from "@archetype/i18n";
import { Providers } from "./providers";
import { fontVariables } from "./fonts";
import { en } from "./messages/en";
import { vi } from "./messages/vi";
import "./globals.css";

export const metadata: Metadata = {
  title: "IT Ticket | Archetype Group",
  description: "Module IT Ticket",
  // See apps/shell/app/layout.tsx's doc comment - same reasoning, both apps are
  // behind-auth and never meant to be search-indexed.
  robots: { index: false, follow: false },
};

// Async Server Component - reads the locale cookie here (see apps/shell/app/layout.tsx
// and @archetype/i18n's own doc comment for the full rationale) and passes it to
// Providers (a Client Component - see that file's own doc comment for why this can't
// be read there directly).
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [rawLocale, timeZone] = await Promise.all([getRequestLocale(), getRequestTimeZone()]);
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = pickMessages(locale, { en, vi });

  return (
    <html lang={locale} className={`h-full antialiased ${fontVariables}`}>
      <body
        className="min-h-full flex flex-col"
        // Browser extensions (e.g. ColorZilla) inject attributes into <body> before
        // hydration - not a real bug, just silences that false-positive warning.
        suppressHydrationWarning
      >
        <Providers locale={locale} timeZone={timeZone} messages={t}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
