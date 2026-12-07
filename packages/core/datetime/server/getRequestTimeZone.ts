import { cookies } from "next/headers";
import { DEFAULT_LOCALE, TIME_ZONE_COOKIE_NAME, isLocale, resolveTimeZone } from "@archetype/i18n";
import { getRequestLocale } from "../../locale/getRequestLocale";
import { defaultTimeZone } from "../defaultTimeZone";
import { createDateFormatter } from "../formatters";
import type { DateFormatter } from "../formatters";

/**
 * The viewer's time zone for the current request: the saved cookie (written by
 * `<TimeZoneSync/>` from their profile or browser) when it holds a real zone, else the
 * org default. Server Components only (see ../../server.ts). Never throws: a missing or
 * tampered cookie just falls back.
 */
export async function getRequestTimeZone(): Promise<string> {
  const raw = (await cookies()).get(TIME_ZONE_COOKIE_NAME)?.value;
  let saved: string | undefined;

  try {
    saved = raw === undefined ? undefined : decodeURIComponent(raw);
  } catch {
    saved = undefined;
  }

  return resolveTimeZone([saved], defaultTimeZone);
}

/** The date formatter for the current request's viewer - the Server Component twin of
 * `useDateFormatter()`: same locale and zone, so server and client output match. */
export async function getRequestDateFormatter(): Promise<DateFormatter> {
  const [rawLocale, timeZone] = await Promise.all([getRequestLocale(), getRequestTimeZone()]);

  return createDateFormatter({
    locale: isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE,
    timeZone,
  });
}
