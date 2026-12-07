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

/** Who a date is formatted for. Both are always passed explicitly - never taken from
 * the machine the code happens to run on (the server's zone is not the viewer's). */
export interface DateFormatContext {
  locale: Locale;
  /** An IANA zone already validated by `isTimeZone()`. */
  timeZone: string;
}

/** Calendar dates are formatted in UTC from their UTC-midnight Date, so the day shown
 * is always the day written, whatever the viewer's zone. */
const CALENDAR_DATE_TIME_ZONE = "UTC";

// One cache for every formatter instance: creating an Intl formatter is far slower than
// using one (GitLab measured ~300x), and a table can format hundreds of cells.
const formatterCache = new Map<string, Intl.DateTimeFormat | Intl.RelativeTimeFormat>();

function cached<T extends Intl.DateTimeFormat | Intl.RelativeTimeFormat>(
  key: string,
  create: () => T,
): T {
  const hit = formatterCache.get(key);
  if (hit) {
    return hit as T;
  }

  // A plain size cap, not an LRU: the working set per process is small (2 locales x
  // the zones actually in use x ~10 presets), so hitting the cap at all means something
  // unusual - start over rather than grow without bound.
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
  /** A day on the calendar ("YYYY-MM-DD") - never shifted by any zone. */
  formatCalendarDate(value: string | null | undefined, preset?: CalendarDatePreset): string;
  /** From-to between 2 instants, without repeating the shared parts ("7-9 Dec 2026"). */
  formatInstantRange(
    start: InstantInput | null | undefined,
    end: InstantInput | null | undefined,
    preset?: DateTimePreset,
  ): string;
  /** "3 minutes ago" / "in 2 days", relative to `now`. */
  formatRelativeTime(value: InstantInput | null | undefined, now: InstantInput): string;
  /** The canonical ISO string for a `<time dateTime>` attribute, or null if invalid. */
  toIsoString(value: InstantInput | null | undefined): string | null;
}

/**
 * Creates the formatter for one viewer. Pure - works the same in a Server Component
 * (`getRequestDateFormatter()` in @archetype/core/server), a Client Component
 * (`useDateFormatter()`), a test, or a CSV export. Invalid input renders
 * INVALID_DATE_TEXT instead of throwing or showing "Invalid Date".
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

      // formatRange throws when start > end - order them instead of failing.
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
