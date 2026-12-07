"use client";

import {
  DEFAULT_CALENDAR_DATE_PRESET,
  DEFAULT_INSTANT_PRESET,
  INSTANT_TOOLTIP_PRESET,
} from "./constants";
import type { CalendarDatePreset, DateTimePreset } from "./constants";
import type { InstantInput } from "./parse";
import { normalizeCalendarDate } from "./parse";
import { useDateFormatter } from "./useDateFormatter";
import { useNow } from "./useNow";

interface InstantTextProps {
  value: InstantInput | null | undefined;
  className?: string;
}

/**
 * The standard way to SHOW a moment in time: a semantic `<time>` (machine-readable
 * `dateTime`), formatted in the viewer's zone, with the exact moment and zone in the
 * tooltip. Presentational only - styling comes from `className`.
 */
export function FormattedInstant({
  value,
  preset = DEFAULT_INSTANT_PRESET,
  className,
}: InstantTextProps & { preset?: DateTimePreset }) {
  const format = useDateFormatter();
  const iso = format.toIsoString(value);

  return (
    <time
      dateTime={iso ?? undefined}
      title={iso ? format.formatInstant(value, INSTANT_TOOLTIP_PRESET) : undefined}
      className={className}
    >
      {format.formatInstant(value, preset)}
    </time>
  );
}

/** The standard way to show a calendar date (birthday, leave day): never shifted by
 * the viewer's zone. */
export function FormattedCalendarDate({
  value,
  preset = DEFAULT_CALENDAR_DATE_PRESET,
  className,
}: {
  value: string | null | undefined;
  preset?: CalendarDatePreset;
  className?: string;
}) {
  const format = useDateFormatter();
  const normalized = value ? normalizeCalendarDate(value) : null;

  return (
    <time dateTime={normalized ?? undefined} className={className}>
      {format.formatCalendarDate(value, preset)}
    </time>
  );
}

/**
 * "3 minutes ago", kept up to date by the page's one shared timer (`useNow()`). Server
 * render and hydration show the absolute date instead (no "now" to agree on), then it
 * switches to the relative wording - so no hydration mismatch and no
 * `suppressHydrationWarning`.
 */
export function RelativeTime({ value, className }: InstantTextProps) {
  const format = useDateFormatter();
  const now = useNow();
  const iso = format.toIsoString(value);

  return (
    <time
      dateTime={iso ?? undefined}
      title={iso ? format.formatInstant(value, INSTANT_TOOLTIP_PRESET) : undefined}
      className={className}
    >
      {now === null ? format.formatInstant(value) : format.formatRelativeTime(value, now)}
    </time>
  );
}
