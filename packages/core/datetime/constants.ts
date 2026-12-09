import type { Locale } from "@archetype/i18n";

/**
 * Every date display format, by name; screens pick a preset, never an ad-hoc format.
 * Plain `Intl.DateTimeFormat` options: the locale sets order and words, the viewer the zone.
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
  /** 7 Dec 2026, 17:00 GMT+7 - for cross-office actions and tooltips. */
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

/** Presets valid for a calendar date (no time, no zone conversion). */
export const CALENDAR_DATE_PRESETS = [
  "date",
  "dateNumeric",
  "dateLong",
  "weekdayDate",
  "monthYear",
] as const satisfies readonly DateTimePreset[];

export type CalendarDatePreset = (typeof CALENDAR_DATE_PRESETS)[number];

/** Default preset. */
export const DEFAULT_INSTANT_PRESET: DateTimePreset = "dateTime";
export const DEFAULT_CALENDAR_DATE_PRESET: CalendarDatePreset = "date";

/** Tooltip preset for every displayed instant (exact moment and zone). */
export const INSTANT_TOOLTIP_PRESET: DateTimePreset = "dateTimeWithZone";

/** BCP 47 tag per app locale. "en-GB", not "en-US": day-month order and 24-hour clock. */
export const INTL_LOCALE_TAGS: Record<Locale, string> = {
  en: "en-GB",
  vi: "vi-VN",
};

/** Shown for an unreadable date instead of "Invalid Date". */
export const INVALID_DATE_TEXT = "—";

/**
 * Relative-time units, largest first, sizes in seconds (approximate: a month is an
 * average, a year is 365 days). The largest unit that fits is used.
 */
type RelativeTimeStep = { readonly unit: Intl.RelativeTimeFormatUnit; readonly seconds: number };

/** Smallest unit shown (down to the "now" threshold). */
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

/** Refresh interval of the page's one shared `useNow()` timer (matches the smallest unit). */
export const NOW_TICK_INTERVAL_MS = 60_000;

/** Cap on cached `Intl` formatters: a server serves many zones, so it must not grow forever. */
export const MAX_CACHED_FORMATTERS = 500;
