// Split from index.ts so LocaleProvider.tsx can import these without an import cycle.

/** Every supported locale - add one here and the `Locale` type follows. */
export const SUPPORTED_LOCALES = ["en", "vi"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

/** English is the default: a product decision, not list order. */
export const DEFAULT_LOCALE: Locale = "en";

/** Host-only cookie (no Domain), so every zone proxied under this host reads it.
 * Prefixed so it can't collide with another app's "locale" cookie on the same host. */
export const LOCALE_COOKIE_NAME = "archetype-locale";

/** The pre-prefix name: still read (so nobody loses their choice) and removed on the
 * next write. Drop once PREFERENCE_COOKIE_MAX_AGE_SECONDS has passed (2027-12). */
export const LEGACY_LOCALE_COOKIE_NAME = "locale";

/** Lifetime of the locale/time-zone preference cookies: one year. */
export const PREFERENCE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function isLocale(value: string | undefined | null): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value ?? "");
}
