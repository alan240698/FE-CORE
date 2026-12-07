"use client";

import { SessionBootstrap, StoreProvider, TimeZoneSync } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";

/**
 * App-wide client context for EVERY page of the shell - the locale and time zone, the
 * Redux store, the session restore and the time-zone sync - and nothing visual. The workspace chrome (AppFrame, sidebar,
 * tabs, dialogs) is NOT here: it belongs only to the `(workspace)` route group
 * (`(workspace)/layout.tsx`), so pages outside it - the sign-in pages in `(auth)` -
 * render without it.
 *
 * Must be a separate "use client" module, not composed in layout.tsx: a Server
 * Component can't render client context providers that take non-serializable props
 * (same reasoning as apps/it-ticket/app/providers.tsx).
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
