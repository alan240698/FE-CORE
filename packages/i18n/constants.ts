// Locale constants/types shared by index.ts AND LocaleProvider.tsx - split out into
// its own file specifically to avoid a circular import between those 2 (index.ts
// re-exports LocaleProvider, so LocaleProvider importing locale constants back FROM
// index.ts would be a real cycle - confirmed by depcruise's no-circular check).

export type Locale = "en" | "vi";

// English is the default - deliberate product decision, not just "first in the list".
export const DEFAULT_LOCALE: Locale = "en";

export const SUPPORTED_LOCALES: readonly Locale[] = ["en", "vi"];

// No explicit Domain attribute when this is written (see LocaleProvider.tsx) - a
// host-only cookie is already sent on every request to this app's own domain
// regardless of path, which is enough for every "internal" zone module today (proxied
// under the SAME domain, see apps/shell/proxy.ts) without needing cross-domain cookie
// scoping. A future "standalone" zone module (its own domain) would need its own
// cookie-domain decision - not solved here, since no standalone module exists yet.
export const LOCALE_COOKIE_NAME = "locale";

export function isLocale(value: string | undefined | null): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value ?? "");
}
