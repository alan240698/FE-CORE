import type { Locale } from "@archetype/i18n";

/**
 * EVERY way a date/time is shown in this app, by name. A screen picks a name, never an
 * ad-hoc format: change a preset here and every screen using it follows, and a new way
 * of showing dates is one new entry, nothing else (same pattern as next-intl's
 * `formats.dateTime`, GitLab's `localeDateFormat`, Grafana's `systemDateFormats`).
 *
 * Values are plain `Intl.DateTimeFormat` options - the locale decides the order and
 * words ("7 Dec 2026" / "7 thg 12, 2026"), the time zone comes from the viewer.
 */
export const DATE_TIME_PRESETS = {
  /** 7 Dec 2026 */
  date: { dateStyle: "medium" },
  /** 07/12/2026 */
  dateNumeric: { day: "2-digit", month: "2-digit", year: "numeric" },
  /** 7 December 2026 */
  dateLong: { dateStyle: "long" },
  /** Monday, 7 December 2026 */
  weekdayDate: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  /** December 2026 */
  monthYear: { month: "long", year: "numeric" },
  /** 17:00 */
  time: { timeStyle: "short" },
  /** 7 Dec 2026, 17:00 */
  dateTime: { dateStyle: "medium", timeStyle: "short" },
  /** 07/12/2026, 17:00 */
  dateTimeNumeric: {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  },
  /** 7 Dec 2026, 17:00 GMT+7 - for anything people act on across offices, and tooltips. */
  dateTimeWithZone: {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateTimePreset = keyof typeof DATE_TIME_PRESETS;

/** The presets that make sense for a calendar date (no time of day) - a birthday or a
 * leave day has no hour to show and no time zone to convert. */
export const CALENDAR_DATE_PRESETS = [
  "date",
  "dateNumeric",
  "dateLong",
  "weekdayDate",
  "monthYear",
] as const satisfies readonly DateTimePreset[];

export type CalendarDatePreset = (typeof CALENDAR_DATE_PRESETS)[number];

/** The preset used when a caller names none. */
export const DEFAULT_INSTANT_PRESET: DateTimePreset = "dateTime";
export const DEFAULT_CALENDAR_DATE_PRESET: CalendarDatePreset = "date";

/** Shown in a tooltip / `title` next to every displayed instant, so the exact moment
 * and its zone are always one hover away. */
export const INSTANT_TOOLTIP_PRESET: DateTimePreset = "dateTimeWithZone";

/**
 * The BCP 47 tag each app locale formats with. "en-GB", not "en-US": day-month order
 * and a 24-hour clock, matching how the backend and the Vietnamese UI already show
 * dates. Change the region here to change it everywhere.
 */
export const INTL_LOCALE_TAGS: Record<Locale, string> = {
  en: "en-GB",
  vi: "vi-VN",
};

/** Shown instead of a date that can't be read (never a raw "Invalid Date"). */
export const INVALID_DATE_TEXT = "—";

/**
 * Relative time ("3 minutes ago") picks the largest unit whose size fits the
 * distance. Ordered largest first; sizes in seconds (a month is an average, a year is
 * 365 days so "exactly a year ago" reads "last year" - relative wording is approximate
 * by nature).
 */
type RelativeTimeStep = { readonly unit: Intl.RelativeTimeFormatUnit; readonly seconds: number };

/** The smallest unit shown - also used for anything below it (down to the "now"
 * threshold). */
export const SMALLEST_RELATIVE_TIME_UNIT: RelativeTimeStep = { unit: "minute", seconds: 60 };

export const RELATIVE_TIME_UNITS: readonly RelativeTimeStep[] = [
  { unit: "year", seconds: 31_536_000 },
  { unit: "month", seconds: 2_629_800 },
  { unit: "week", seconds: 604_800 },
  { unit: "day", seconds: 86_400 },
  { unit: "hour", seconds: 3_600 },
  SMALLEST_RELATIVE_TIME_UNIT,
];

/** Closer than this is "now" rather than "12 seconds ago". */
export const RELATIVE_TIME_NOW_THRESHOLD_SECONDS = 45;

/** How often relative times on screen refresh - one shared timer for the whole page
 * (`useNow()`), not one per row. A minute matches the smallest unit shown. */
export const NOW_TICK_INTERVAL_MS = 60_000;

/** Upper bound on cached `Intl` formatter instances (locale x zone x preset). A server
 * process serves many viewers in many zones, so the cache must not grow forever. */
export const MAX_CACHED_FORMATTERS = 500;
