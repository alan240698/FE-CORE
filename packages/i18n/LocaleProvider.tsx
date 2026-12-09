"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  LEGACY_LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_NAME,
  PREFERENCE_COOKIE_MAX_AGE_SECONDS,
  isLocale,
} from "./constants";
import type { Locale } from "./constants";
import { LEGACY_TIME_ZONE_COOKIE_NAME, TIME_ZONE_COOKIE_NAME, isTimeZone } from "./timeZone";

interface LocaleContextValue {
  locale: Locale;
  /** Ignores a value that isn't a supported locale. */
  setLocale: (locale: Locale) => void;
  /** The IANA time zone every date on the page is shown in. */
  timeZone: string;
  /** Ignores a value that isn't a real time zone (see `isTimeZone()`). */
  setTimeZone: (timeZone: string) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

/**
 * UI preferences, not secrets, so readable by JS (no HttpOnly). `Path=/` so every zone
 * gets them; `Secure` whenever the page itself is HTTPS.
 */
function writePreferenceCookie(name: string, legacyName: string, value: string) {
  const secure = window.location.protocol === "https:" ? "; secure" : "";
  document.cookie =
    `${name}=${encodeURIComponent(value)}; path=/; ` +
    `max-age=${PREFERENCE_COOKIE_MAX_AGE_SECONDS}; samesite=lax${secure}`;
  document.cookie = `${legacyName}=; path=/; max-age=0; samesite=lax${secure}`;
}

/**
 * Client-side locale and time zone, seeded from the server-read cookies (each app's
 * layout passes `initialLocale`/`initialTimeZone`), so the server and the first client
 * render format identically (no hydration mismatch).
 *
 * A setter updates the context (instant re-render) and the cookie (so the next server
 * render agrees). Changing the locale also updates `<html lang>` for screen readers.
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
    if (!isLocale(next)) {
      return;
    }
    setLocaleState(next);
    writePreferenceCookie(LOCALE_COOKIE_NAME, LEGACY_LOCALE_COOKIE_NAME, next);
    document.documentElement.lang = next;
  }, []);

  const setTimeZone = useCallback((next: string) => {
    if (!isTimeZone(next)) {
      return;
    }
    setTimeZoneState(next);
    writePreferenceCookie(TIME_ZONE_COOKIE_NAME, LEGACY_TIME_ZONE_COOKIE_NAME, next);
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
