"use client";

import { useMemo } from "react";
import { useLocale } from "@archetype/i18n";
import { createDateFormatter } from "./formatters";
import type { DateFormatter } from "./formatters";

/**
 * Date formatter for the viewer's locale and zone from `<LocaleProvider>`.
 * Server Components: use `getRequestDateFormatter()`.
 */
export function useDateFormatter(): DateFormatter {
  const { locale, timeZone } = useLocale();

  return useMemo(() => createDateFormatter({ locale, timeZone }), [locale, timeZone]);
}
