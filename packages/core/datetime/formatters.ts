import type { Locale } from "@archetype/i18n";
import {
  DATE_TIME_PRESETS,
  DEFAULT_CALENDAR_DATE_PRESET,
  DEFAULT_INSTANT_PRESET,
  INTL_LOCALE_TAGS,
  INVALID_DATE_TEXT,
  MAX_CACHED_FORMATTERS,
  RELATIVE_TIME_NOW_THRESHOLD_SECONDS,
  RELATIVE_TIME_UNITS,
  SMALLEST_RELATIVE_TIME_UNIT,
} from "./constants";
import type { CalendarDatePreset, DateTimePreset } from "./constants";
import {
  calendarDateToUtcDate,
  normalizeCalendarDate,
  parseCalendarDate,
  parseInstant,
} from "./parse";
import type { InstantInput } from "./parse";

/** The viewer. Always explicit: the server's zone is not the viewer's. */
export interface DateFormatContext {
  locale: Locale;
  /** An IANA zone already validated by `isTimeZone()`. */
  timeZone: string;
}

/** Calendar dates format in UTC from UTC midnight, so the day shown is the day written. */
const CALENDAR_DATE_TIME_ZONE = "UTC";

// Creating an Intl formatter is far slower than using one (~300x), so cache them.
const formatterCache = new Map<string, Intl.DateTimeFormat | Intl.RelativeTimeFormat>();

function cached<T extends Intl.DateTimeFormat | Intl.RelativeTimeFormat>(
  key: string,
  create: () => T,
): T {
  const hit = formatterCache.get(key);
  if (hit) {
    return hit as T;
  }

  // Plain cap, not LRU: the working set is small, so hitting it is unusual; start over.
  if (formatterCache.size >= MAX_CACHED_FORMATTERS) {
    formatterCache.clear();
  }

  const created = create();
  formatterCache.set(key, created);
  return created;
}

function getDateTimeFormat(locale: Locale, timeZone: string, preset: DateTimePreset) {
  return cached(
    `dt|${locale}|${timeZone}|${preset}`,
    () =>
      new Intl.DateTimeFormat(INTL_LOCALE_TAGS[locale], {
        ...DATE_TIME_PRESETS[preset],
        timeZone,
      }),
  );
}

function getRelativeTimeFormat(locale: Locale) {
  return cached(
    `rt|${locale}`,
    () => new Intl.RelativeTimeFormat(INTL_LOCALE_TAGS[locale], { numeric: "auto" }),
  );
}

/** Every date-formatting operation, bound to one viewer's locale and zone. */
export interface DateFormatter {
  readonly locale: Locale;
  readonly timeZone: string;
  /** One moment in time, shown in the viewer's zone. */
  formatInstant(value: InstantInput | null | undefined, preset?: DateTimePreset): string;
  /** A calendar day ("YYYY-MM-DD"), never shifted by any zone. */
  formatCalendarDate(value: string | null | undefined, preset?: CalendarDatePreset): string;
  /** Range between 2 instants, sharing common parts ("7-9 Dec 2026"). */
  formatInstantRange(
    start: InstantInput | null | undefined,
    end: InstantInput | null | undefined,
    preset?: DateTimePreset,
  ): string;
  /** "3 minutes ago" / "in 2 days", relative to `now`. */
  formatRelativeTime(value: InstantInput | null | undefined, now: InstantInput): string;
  /** ISO string for `<time dateTime>`, or null if invalid. */
  toIsoString(value: InstantInput | null | undefined): string | null;
}

/**
 * Pure formatter for one viewer; same output on server and client. Invalid input renders
 * INVALID_DATE_TEXT instead of throwing.
 */
export function createDateFormatter({ locale, timeZone }: DateFormatContext): DateFormatter {
  return {
    locale,
    timeZone,

    formatInstant(value, preset = DEFAULT_INSTANT_PRESET) {
      const date = parseInstant(value);
      return date ? getDateTimeFormat(locale, timeZone, preset).format(date) : INVALID_DATE_TEXT;
    },

    formatCalendarDate(value, preset = DEFAULT_CALENDAR_DATE_PRESET) {
      const normalized = value ? normalizeCalendarDate(value) : null;
      const parts = normalized ? parseCalendarDate(normalized) : null;

      return parts
        ? getDateTimeFormat(locale, CALENDAR_DATE_TIME_ZONE, preset).format(
            calendarDateToUtcDate(parts),
          )
        : INVALID_DATE_TEXT;
    },

    formatInstantRange(start, end, preset = DEFAULT_INSTANT_PRESET) {
      const from = parseInstant(start);
      const to = parseInstant(end);
      if (!from || !to) {
        return INVALID_DATE_TEXT;
      }

      // formatRange throws when start > end.
      const [first, last] = from <= to ? [from, to] : [to, from];
      return getDateTimeFormat(locale, timeZone, preset).formatRange(first, last);
    },

    formatRelativeTime(value, now) {
      const date = parseInstant(value);
      const reference = parseInstant(now);
      if (!date || !reference) {
        return INVALID_DATE_TEXT;
      }

      const diffSeconds = (date.getTime() - reference.getTime()) / 1000;
      const format = getRelativeTimeFormat(locale);

      if (Math.abs(diffSeconds) < RELATIVE_TIME_NOW_THRESHOLD_SECONDS) {
        return format.format(0, "second");
      }

      const step =
        RELATIVE_TIME_UNITS.find(({ seconds }) => Math.abs(diffSeconds) >= seconds) ??
        SMALLEST_RELATIVE_TIME_UNIT;

      return format.format(Math.round(diffSeconds / step.seconds), step.unit);
    },

    toIsoString(value) {
      return parseInstant(value)?.toISOString() ?? null;
    },
  };
}
