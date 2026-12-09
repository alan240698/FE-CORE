// Split from index.ts for the same reason as ./constants.ts.

/** The viewer's IANA time zone, so Server Components render dates in the browser's zone
 * (`getRequestTimeZone()` in @archetype/core/server). Host-only, like the locale cookie. */
export const TIME_ZONE_COOKIE_NAME = "archetype-timezone";

/** Pre-prefix name - read as a fallback, removed on the next write (see constants.ts). */
export const LEGACY_TIME_ZONE_COOKIE_NAME = "timezone";

/** The longest real IANA name is ~32 characters; anything longer is not one. */
const MAX_TIME_ZONE_LENGTH = 64;

/** Characters an IANA name can contain; checked before an untrusted value reaches `Intl`. */
const TIME_ZONE_PATTERN = /^[A-Za-z][A-Za-z0-9_+\-/]*$/;

const knownTimeZones = new Set<string>();

/** True when `Intl` knows `value`. Every external time zone (cookie, API, browser) goes
 * through this: an unknown one makes `Intl.DateTimeFormat` throw and breaks the page. */
export function isTimeZone(value: string | null | undefined): value is string {
  if (!value || value.length > MAX_TIME_ZONE_LENGTH || !TIME_ZONE_PATTERN.test(value)) {
    return false;
  }

  if (knownTimeZones.has(value)) {
    return true;
  }

  try {
    // Validation, not formatting: the one allowed use outside core's datetime module.
    // eslint-disable-next-line no-restricted-properties
    new Intl.DateTimeFormat("en", { timeZone: value });
    knownTimeZones.add(value);
    return true;
  } catch {
    return false;
  }
}

/** The browser's own time zone, or null on the server / when the runtime can't tell. */
export function getBrowserTimeZone(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  // eslint-disable-next-line no-restricted-properties
  const zone = new Intl.DateTimeFormat().resolvedOptions().timeZone;

  return isTimeZone(zone) ? zone : null;
}

/** The first valid candidate (most preferred first), else `fallback`. */
export function resolveTimeZone(
  candidates: ReadonlyArray<string | null | undefined>,
  fallback: string,
): string {
  return candidates.find(isTimeZone) ?? fallback;
}
