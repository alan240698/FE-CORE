"use client";

import { SessionBootstrap, StoreProvider } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";

/**
 * App-wide client context for EVERY page of the shell - the locale, the Redux store, and
 * the session restore - and nothing visual. The workspace chrome (AppFrame, sidebar,
 * tabs, dialogs) is NOT here: it belongs only to the `(workspace)` route group
 * (`(workspace)/layout.tsx`), so pages outside it - the sign-in pages in `(auth)` -
 * render without it.
 *
 * Must be a separate "use client" module, not composed in layout.tsx: a Server
 * Component can't render client context providers that take non-serializable props
 * (same reasoning as apps/it-ticket/app/providers.tsx).
 */
export function Providers({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <LocaleProvider initialLocale={locale}>
      <StoreProvider>
        <SessionBootstrap />
        {children}
      </StoreProvider>
    </LocaleProvider>
  );
}
