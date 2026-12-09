// Split from index.ts so LocaleProvider.tsx can import these without an import cycle.

/** Every supported locale - add one here and the `Locale` type follows. */
export const SUPPORTED_LOCALES = ["en", "vi"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

/** English is the default: a product decision, not list order. */
export const DEFAULT_LOCALE: Locale = "en";

/** Host-only cookie (no Domain), so every zone proxied under this host reads it. */
export const LOCALE_COOKIE_NAME = "locale";

/** Lifetime of the locale/time-zone preference cookies: one year. */
export const PREFERENCE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function isLocale(value: string | undefined | null): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value ?? "");
}
