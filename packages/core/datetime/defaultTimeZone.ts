import { isTimeZone } from "@archetype/i18n";

/** The organisation's default zone (head office), used until a viewer's own zone is
 * known. Same value as `environments.config.ts`'s NEXT_PUBLIC_DEFAULT_TIME_ZONE - kept
 * here too only because that root file can't be imported from a package (same as
 * `authMethod.ts`). */
export const ORG_DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";

/**
 * Parses NEXT_PUBLIC_DEFAULT_TIME_ZONE. Unset -> `ORG_DEFAULT_TIME_ZONE`. Set to
 * something that isn't a real IANA zone -> throws, so a typo fails the build loudly
 * instead of every date on every page throwing a RangeError at runtime.
 */
export function parseDefaultTimeZone(value: string | undefined): string {
  if (value === undefined) {
    return ORG_DEFAULT_TIME_ZONE;
  }

  if (!isTimeZone(value)) {
    throw new Error(
      `NEXT_PUBLIC_DEFAULT_TIME_ZONE must be an IANA time zone such as "Asia/Ho_Chi_Minh" (got "${value}").`,
    );
  }

  return value;
}

/** The zone a viewer sees dates in when neither their profile nor their browser has
 * told us theirs yet (e.g. the very first server render). */
export const defaultTimeZone: string = parseDefaultTimeZone(
  process.env.NEXT_PUBLIC_DEFAULT_TIME_ZONE,
);
