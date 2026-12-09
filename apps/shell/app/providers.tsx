"use client";

import { SessionBootstrap, StoreProvider, TimeZoneSync } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";

/**
 * App-wide client context (locale, time zone, store, session restore), nothing visual.
 * Workspace chrome lives in `(workspace)/layout.tsx`, so `(auth)` pages render without it.
 * A separate "use client" file because a Server Component layout can't pass
 * non-serializable props to client providers.
 */
export function Providers({
  locale,
  timeZone,
  children,
}: {
  locale: Locale;
  timeZone: string;
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={locale} initialTimeZone={timeZone}>
      <StoreProvider>
        <SessionBootstrap />
        <TimeZoneSync />
        {children}
      </StoreProvider>
    </LocaleProvider>
  );
}
