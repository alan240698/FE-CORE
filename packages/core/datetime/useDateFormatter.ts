"use client";

import { useMemo } from "react";
import { useLocale } from "@archetype/i18n";
import { createDateFormatter } from "./formatters";
import type { DateFormatter } from "./formatters";

/**
 * The date formatter for the current viewer - their locale and time zone, straight from
 * `<LocaleProvider>`. Re-renders its consumers when either changes (language switch,
 * the profile zone arriving via `<TimeZoneSync/>`).
 *
 * For Server Components use `getRequestDateFormatter()` from @archetype/core/server -
 * same functions, same output for the same request.
 */
export function useDateFormatter(): DateFormatter {
  const { locale, timeZone } = useLocale();

  return useMemo(() => createDateFormatter({ locale, timeZone }), [locale, timeZone]);
}
