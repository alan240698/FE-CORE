/**
 * Strict parsing of backend dates: INSTANTS (RFC 3339 with a zone) and CALENDAR DATES
 * ("YYYY-MM-DD", no time or zone). Never `new Date(str)` on API data: it uses the
 * machine's zone for zoneless strings and reads "07/12/2026" as 12 July.
 */

export type InstantInput = string | number | Date;

/** Calendar date parts; month is 1-12. */
export interface CalendarDateParts {
  year: number;
  month: number;
  day: number;
}

// date T hh:mm [:ss [.fraction]] zone - zone required.
const INSTANT_PATTERN =
  /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})$/;

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

// Laravel's default `date` cast output; accepted until backend ticket 6B ships `date:Y-m-d`.
const LEGACY_MIDNIGHT_UTC_PATTERN = /^(\d{4}-\d{2}-\d{2})T00:00:00(?:\.0{1,9})?Z$/;

/** RFC 3339 with zone -> Date, or null. Microseconds are truncated, not rounded. */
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

/** Instant input -> valid Date, or null if ambiguous. */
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

export function isInstantString(value: string): boolean {
  return parseInstantString(value) !== null;
}

/** "YYYY-MM-DD" -> parts, or null (also for non-existent days like "2026-02-30"). */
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
 * Backend calendar date -> "YYYY-MM-DD", or null. The legacy midnight-UTC form keeps its
 * date part as written: converting it would shift the day west of UTC.
 */
export function normalizeCalendarDate(value: string): string | null {
  const legacy = LEGACY_MIDNIGHT_UTC_PATTERN.exec(value);
  const candidate = legacy ? legacy[1] : value;

  return parseCalendarDate(candidate) ? (candidate ?? null) : null;
}

/** Parts -> Date at UTC midnight. Only for formatting with `timeZone: "UTC"`. */
export function calendarDateToUtcDate({ year, month, day }: CalendarDateParts): Date {
  return new Date(Date.UTC(year, month - 1, day));
}
