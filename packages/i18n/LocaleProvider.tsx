"use client";

import { createContext, useCallback, useContext, useState } from "react";
import type { ReactNode } from "react";
import { LOCALE_COOKIE_NAME } from "./constants";
import type { Locale } from "./constants";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

/**
 * Client-side locale state, seeded from the server-read cookie value - each app's
 * layout.tsx reads LOCALE_COOKIE_NAME via `next/headers`'s `cookies()` and passes the
 * result in as `initialLocale`. Mirrors StoreProvider's own "seed once from the
 * server, then own the state client-side" shape (see @archetype/core/store/Provider.tsx).
 *
 * `setLocale()` does 2 things: updates this Context's React state (an INSTANT
 * re-render of every `useLocale()` consumer, no network round-trip - this is what
 * makes the switch feel immediate) and writes the cookie (so the NEXT full page
 * load/Server Component render starts in the new locale too - Server Components don't
 * subscribe to this Context, so there is no other way to tell them about the change).
 */
export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    // 1 year, root path, Lax - a UI preference, not a security-sensitive value, so no
    // httpOnly/Secure restriction is needed. Path=/ (not the current basePath) so it's
    // sent on every request to this domain, including a proxied "internal" module's
    // own path (see apps/shell/proxy.ts).
    document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
  }, []);

  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error(
      "useLocale() must be called within a <LocaleProvider> - see each app's layout.tsx.",
    );
  }
  return ctx;
}
