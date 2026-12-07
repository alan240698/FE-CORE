// Time-zone constants and validation, shared by index.ts AND LocaleProvider.tsx (split
// out for the same reason as ./constants.ts - no cycle between those 2).

/** Cookie holding the viewer's IANA time zone (e.g. "Asia/Ho_Chi_Minh"), so Server
 * Components render dates in the same zone the browser will - see
 * `getRequestTimeZone()` in @archetype/core/server. Same scope as the locale cookie
 * (host-only, path=/): every internal zone reads the same value. */
export const TIME_ZONE_COOKIE_NAME = "timezone";

/** The longest real IANA name is ~32 characters; anything longer is not one. */
const MAX_TIME_ZONE_LENGTH = 64;

/** Characters an IANA name can contain ("America/Argentina/Buenos_Aires", "Etc/GMT+7",
 * "UTC"). Checked BEFORE handing the value to `Intl`, so an arbitrary cookie or API
 * string never reaches it unfiltered. */
const TIME_ZONE_PATTERN = /^[A-Za-z][A-Za-z0-9_+\-/]*$/;

const knownTimeZones = new Set<string>();

/**
 * True when `value` is a time zone the runtime's `Intl` actually knows. Every time zone
 * that comes from outside (cookie, API, browser) goes through this before it is stored
 * or used - an unknown one would make every `Intl.DateTimeFormat` call throw a
 * RangeError and take the page down with it.
 */
export function isTimeZone(value: string | null | undefined): value is string {
  if (!value || value.length > MAX_TIME_ZONE_LENGTH || !TIME_ZONE_PATTERN.test(value)) {
    return false;
  }

  if (knownTimeZones.has(value)) {
    return true;
  }

  try {
    // The one sanctioned direct use outside @archetype/core's datetime module: it is
    // the validation itself, not formatting.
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

/** The first candidate that is a valid time zone, else `fallback`. Encodes the
 * resolution order in one place: callers list candidates most-preferred first. */
export function resolveTimeZone(
  candidates: ReadonlyArray<string | null | undefined>,
  fallback: string,
): string {
  return candidates.find(isTimeZone) ?? fallback;
}
