// THE ONLY public surface of @archetype/i18n - named exports only, never "export *"
// (see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 2.1).

/**
 * Minimal i18n MECHANISM - not a translation library. The content (the actual
 * message text) lives per-module, in `messages/en.ts`/`messages/vi.ts` files that
 * module owns - see apps/it-ticket/modules/it-ticket/messages/ for the reference
 * pattern.
 *
 * Next.js App Router (unlike the old Pages Router) has no built-in i18n routing, so
 * locale selection is a cookie this package owns the name/default of (LOCALE_COOKIE_NAME,
 * DEFAULT_LOCALE, see ./constants.ts), read server-side (via `next/headers`'s
 * `cookies()`, directly in each app's layout.tsx/page.tsx - this package deliberately
 * does NOT import `next/headers` itself, keeping it usable from a plain React context
 * too, e.g. Storybook) and mirrored into a client-side React Context
 * (`LocaleProvider`/`useLocale`, see LocaleProvider.tsx) for Client Components that
 * can't call `cookies()`.
 *
 * `createMessages()` is an identity function with a generic signature, so a module's
 * message object keeps its literal key types (autocomplete, and a compile error if one
 * locale file is missing/misspells a key the other has).
 */
export function createMessages<T extends Record<string, string>>(messages: T): T {
  return messages;
}

export type { Locale } from "./constants";
export { DEFAULT_LOCALE, SUPPORTED_LOCALES, LOCALE_COOKIE_NAME, isLocale } from "./constants";

import { DEFAULT_LOCALE, isLocale } from "./constants";
import type { Locale } from "./constants";

/**
 * Picks the right locale's message object from a `{ en, vi }` map, given a possibly
 * missing/invalid raw value (e.g. a cookie that was never set, or a stale/tampered
 * one) - always falls back to DEFAULT_LOCALE rather than throwing, since a bad cookie
 * value should never break the page.
 */
export function pickMessages<T extends Record<string, string>>(
  rawLocale: string | undefined | null,
  messages: Record<Locale, T>,
): T {
  return messages[isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE];
}

export { LocaleProvider, useLocale } from "./LocaleProvider";
export { TIME_ZONE_COOKIE_NAME, getBrowserTimeZone, isTimeZone, resolveTimeZone } from "./timeZone";
