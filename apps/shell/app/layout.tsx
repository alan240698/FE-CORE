import type { Metadata } from "next";
import { cookies } from "next/headers";
import { House, Ticket } from "lucide-react";
import { StoreProvider } from "@archetype/core";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_COOKIE_NAME,
  LocaleProvider,
  pickMessages,
} from "@archetype/i18n";
import { AppShell, LanguageSwitcher } from "@archetype/shared";
import { env } from "../env";
import { fontVariables } from "./fonts";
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
// flash-of-wrong-language. <LocaleProvider> mirrors this same value into a React
// Context for Client Components (Nav, UserStatus, error.tsx) that cannot call
// `cookies()` themselves.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const rawLocale = (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const t = pickMessages(locale, { en, vi });

  return (
    <html lang={locale} className={`h-full antialiased ${fontVariables}`}>
      <body className="min-h-full flex flex-col" data-api-base={env.NEXT_PUBLIC_API_BASE_URL}>
        <LocaleProvider initialLocale={locale}>
          <StoreProvider>
            <AppShell
              brandName="Archetype Group"
              productName="Intranet portal"
              navItems={[
                { label: t.heading, href: "/", icon: <House />, active: true },
                { label: "IT Ticket", href: "/it-ticket", icon: <Ticket /> },
              ]}
              userName={t.userGuest}
              headerContent={<LanguageSwitcher />}
            >
              {children}
            </AppShell>
          </StoreProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
