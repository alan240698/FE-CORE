import { isTimeZone } from "@archetype/i18n";

/** Head-office zone, used until the viewer's is known. Mirrors `environments.config.ts`
 * (a package can't import that root file). */
export const ORG_DEFAULT_TIME_ZONE = "Asia/Ho_Chi_Minh";

/**
 * Parses NEXT_PUBLIC_DEFAULT_TIME_ZONE (unset -> `ORG_DEFAULT_TIME_ZONE`). Throws on an
 * invalid zone so a typo fails the build, not every date at runtime.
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

/** Zone used before the profile or browser zone is known (e.g. first server render). */
export const defaultTimeZone: string = parseDefaultTimeZone(
  process.env.NEXT_PUBLIC_DEFAULT_TIME_ZONE,
);
