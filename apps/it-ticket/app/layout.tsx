import type { Metadata } from "next";
import { getRequestLocale, getRequestTimeZone } from "@archetype/core/server";
import { DEFAULT_LOCALE, isLocale } from "@archetype/i18n";
import { Providers } from "./providers";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "IT Ticket | Archetype Group",
  description: "Module IT Ticket",
  // Behind sign-in: never indexed (robots.txt disallows everything too).
  robots: { index: false, follow: false },
};

// Reads locale/time-zone cookies server-side so <html lang> and first render are right.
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
