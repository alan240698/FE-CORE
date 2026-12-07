"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { LOCALE_COOKIE_NAME } from "./constants";
import type { Locale } from "./constants";
import { TIME_ZONE_COOKIE_NAME, isTimeZone } from "./timeZone";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** The IANA time zone every date on the page is shown in. */
  timeZone: string;
  /** Ignores a value that isn't a real time zone (see `isTimeZone()`). */
  setTimeZone: (timeZone: string) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

// 1 year, root path, Lax - UI preferences, not security-sensitive values, so no
// httpOnly/Secure restriction is needed. Path=/ (not the current basePath) so they're
// sent on every request to this domain, including a proxied "internal" module's own
// path (see apps/shell/proxy.ts).
function writePreferenceCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Client-side regional settings - the locale AND the time zone - seeded from the
 * server-read cookies: each app's layout.tsx reads them (`getRequestLocale()`,
 * `getRequestTimeZone()`) and passes the results in as `initialLocale` /
 * `initialTimeZone`. Mirrors StoreProvider's own "seed once from the server, then own
 * the state client-side" shape (see @archetype/core/store/Provider.tsx).
 *
 * Seeding from the server's values is what keeps dates hydration-safe: the server and
 * the browser's first render format with the SAME zone, and a later change (the
 * user's profile zone, see `<TimeZoneSync/>` in @archetype/core) is a normal re-render.
 *
 * Each setter does 2 things: updates this Context's state (an INSTANT re-render of
 * every consumer, no network round-trip) and writes the cookie (so the NEXT full page
 * load/Server Component render starts with the new value too - Server Components don't
 * subscribe to this Context, so there is no other way to tell them about the change).
 */
export function LocaleProvider({
  initialLocale,
  initialTimeZone,
  children,
}: {
  initialLocale: Locale;
  /** Already resolved and validated server-side (`getRequestTimeZone()`). */
  initialTimeZone: string;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [timeZone, setTimeZoneState] = useState(initialTimeZone);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    writePreferenceCookie(LOCALE_COOKIE_NAME, next);
  }, []);

  const setTimeZone = useCallback((next: string) => {
    if (!isTimeZone(next)) {
      return;
    }
    setTimeZoneState(next);
    writePreferenceCookie(TIME_ZONE_COOKIE_NAME, next);
  }, []);

  const value = useMemo(
    () => ({ locale, setLocale, timeZone, setTimeZone }),
    [locale, setLocale, timeZone, setTimeZone],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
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
