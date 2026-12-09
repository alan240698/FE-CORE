// Public surface: named exports only.

/**
 * Minimal i18n mechanism, not a translation library: each module owns its
 * `messages/en.ts` / `messages/vi.ts`. The locale is a cookie read server-side
 * (`getRequestLocale()` in @archetype/core/server) and mirrored into `LocaleProvider`
 * for Client Components. This package never imports `next/headers`, so it also works
 * outside Next.js (Storybook, tests).
 *
 * `createMessages()` is an identity function that keeps literal key types, so a locale
 * file missing or misspelling a key is a compile error.
 */
export function createMessages<T extends Record<string, string>>(messages: T): T {
  return messages;
}

export type { Locale } from "./constants";
export {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  LOCALE_COOKIE_NAME,
  LEGACY_LOCALE_COOKIE_NAME,
  PREFERENCE_COOKIE_MAX_AGE_SECONDS,
  isLocale,
} from "./constants";

import { DEFAULT_LOCALE, isLocale } from "./constants";
import type { Locale } from "./constants";

/** The messages for `rawLocale` (an untrusted cookie value); anything unknown falls
 * back to DEFAULT_LOCALE instead of throwing. */
export function pickMessages<T extends Record<string, string>>(
  rawLocale: string | undefined | null,
  messages: Record<Locale, T>,
): T {
  return messages[isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE];
}

export { LocaleProvider, useLocale } from "./LocaleProvider";
export {
  TIME_ZONE_COOKIE_NAME,
  LEGACY_TIME_ZONE_COOKIE_NAME,
  getBrowserTimeZone,
  isTimeZone,
  resolveTimeZone,
} from "./timeZone";
