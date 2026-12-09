import type { Metadata } from "next";
import { getRequestLocale, getRequestTimeZone } from "@archetype/core/server";
import { DEFAULT_LOCALE, isLocale } from "@archetype/i18n";
// Imported for its side effect: validates the NEXT_PUBLIC_* variables at build time.
import "../env";
import { fontVariables } from "./fonts";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Archetype Group Intranet",
  description: "Shell - host zone for every Archetype Group intranet module",
  // Behind sign-in: never indexed (robots.txt disallows everything too).
  robots: { index: false, follow: false },
};

// Reads locale/time-zone cookies server-side so <html lang> and first render are right.
// Workspace chrome wraps only (workspace), so (auth) pages render without it.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [rawLocale, timeZone] = await Promise.all([getRequestLocale(), getRequestTimeZone()]);
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;

  return (
    <html lang={locale} className={`h-full antialiased ${fontVariables}`}>
      <body
        className="min-h-full flex flex-col"
        // Browser extensions inject <body> attributes before hydration; silence that
        // false-positive warning.
        suppressHydrationWarning
      >
        <Providers locale={locale} timeZone={timeZone}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
