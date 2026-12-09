import { cookies } from "next/headers";
import {
  DEFAULT_LOCALE,
  LEGACY_TIME_ZONE_COOKIE_NAME,
  TIME_ZONE_COOKIE_NAME,
  isLocale,
  resolveTimeZone,
} from "@archetype/i18n";
import { getRequestLocale } from "../../locale/getRequestLocale";
import { defaultTimeZone } from "../defaultTimeZone";
import { createDateFormatter } from "../formatters";
import type { DateFormatter } from "../formatters";

/**
 * Request time zone from the `<TimeZoneSync/>` cookie, else the org default.
 * Never throws: a missing or tampered cookie falls back.
 */
export async function getRequestTimeZone(): Promise<string> {
  const store = await cookies();
  const raw =
    store.get(TIME_ZONE_COOKIE_NAME)?.value ?? store.get(LEGACY_TIME_ZONE_COOKIE_NAME)?.value;
  let saved: string | undefined;

  try {
    saved = raw === undefined ? undefined : decodeURIComponent(raw);
  } catch {
    saved = undefined;
  }

  return resolveTimeZone([saved], defaultTimeZone);
}

/** Server twin of `useDateFormatter()`; output matches the client. */
export async function getRequestDateFormatter(): Promise<DateFormatter> {
  const [rawLocale, timeZone] = await Promise.all([getRequestLocale(), getRequestTimeZone()]);

  return createDateFormatter({
    locale: isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE,
    timeZone,
  });
}
