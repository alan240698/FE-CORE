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

/** An instant as `<time>` in the viewer's zone, with exact moment and zone in the tooltip. */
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

/** A calendar date, never shifted by the viewer's zone. */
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
 * "3 minutes ago", updated by the shared `useNow()` timer. SSR and hydration show the
 * absolute date, avoiding a hydration mismatch.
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
