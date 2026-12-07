/**
 * Strict parsing of the 2 kinds of date values the backend sends (backend ticket 6):
 *
 * - an INSTANT - one moment in time (`created_at`, `expires_at`): RFC 3339 with an
 *   explicit zone, "2026-12-07T03:00:00Z" or "...+07:00".
 * - a CALENDAR DATE - a day on the calendar with no time and no zone (a birthday, a
 *   leave day): "2026-12-07".
 *
 * Never `new Date(someString)` on API data directly: for a string WITHOUT a zone it
 * silently uses whatever zone the machine running it is in, and it reads "07/12/2026"
 * as 12 July (both verified on this repo's Node runtime). These functions reject such
 * input instead of guessing.
 */

export type InstantInput = string | number | Date;

/** A calendar date's parts - month is 1-12, as written. */
export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

// date T hh:mm [:ss [.fraction]] zone - the zone is REQUIRED.
const INSTANT_PATTERN =
  /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

// Laravel's default serialization of a `date` cast ("2026-12-07T00:00:00.000000Z") -
// accepted as a calendar date ONLY until backend ticket 6B ships `date:Y-m-d`.
const LEGACY_MIDNIGHT_UTC_PATTERN = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0{1,9})?Z$/;

/** RFC 3339 string with a zone -> Date, or null. Fractions longer than milliseconds
 * (Laravel sends microseconds) are truncated, not rounded. */
function parseInstantString(value: string): Date | null {
  const match = INSTANT_PATTERN.exec(value);
  if (!match) {
    return null;
  }

  const [, date, hours, minutes, seconds = "00", fraction = "", zone] = match;
  const millis = fraction.padEnd(3, "0").slice(0, 3);
  const time = Date.parse(`${date}T${hours}:${minutes}:${seconds}.${millis}${zone}`);

  return Number.isNaN(time) ? null : new Date(time);
}

/** Any instant input -> a valid Date, or null when it can't be read unambiguously. */
export function parseInstant(value: InstantInput | null | undefined): Date | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "string") {
    return parseInstantString(value);
  }

  const date = new Date(value instanceof Date ? value.getTime() : value);

  return Number.isNaN(date.getTime()) ? null : date;
}

/** True when `value` is an RFC 3339 instant string with a zone. */
export function isInstantString(value: string): boolean {
  return parseInstantString(value) !== null;
}

/** "YYYY-MM-DD" -> its parts, or null - including for days that don't exist
 * ("2026-02-30"). */
export function parseCalendarDate(value: string | null | undefined): CalendarDateParts | null {
  const match = value ? CALENDAR_DATE_PATTERN.exec(value) : null;
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));

  const exists =
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day;

  return exists ? { year, month, day } : null;
}

/**
 * A calendar date as the backend may send it -> canonical "YYYY-MM-DD", or null.
 * Accepts the legacy midnight-UTC form too (see LEGACY_MIDNIGHT_UTC_PATTERN) by taking
 * its date part AS WRITTEN - never converting it to a zone, which is exactly what would
 * move a birthday to the previous day for a viewer west of UTC.
 */
export function normalizeCalendarDate(value: string): string | null {
  const legacy = LEGACY_MIDNIGHT_UTC_PATTERN.exec(value);
  const candidate = legacy ? legacy[1] : value;

  return parseCalendarDate(candidate) ? (candidate ?? null) : null;
}

/** A calendar date's parts -> the Date at UTC midnight. Only for formatting WITH
 * `timeZone: "UTC"`, so the day shown is always the day written. */
export function calendarDateToUtcDate({ year, month, day }: CalendarDateParts): Date {
  return new Date(Date.UTC(year, month - 1, day));
}
