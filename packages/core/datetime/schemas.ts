import { z } from "zod";
import { isInstantString, normalizeCalendarDate } from "./parse";

/** The only Zod schemas for API date fields (ESLint blocks `z.string().datetime()` elsewhere). */

/** RFC 3339 instant with a zone. Zoneless strings are rejected (machine-dependent). */
export const InstantSchema = z.string().refine(isInstantString, {
  message: 'Expected an RFC 3339 timestamp with a time zone, e.g. "2026-12-07T03:00:00Z".',
});

/** Calendar date as "YYYY-MM-DD". Also accepts Laravel's midnight-UTC form, keeping the
 * written date (until backend ticket 6B). */
export const CalendarDateSchema = z.string().transform((value, ctx) => {
  const normalized = normalizeCalendarDate(value);

  if (!normalized) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Expected a calendar date "YYYY-MM-DD", e.g. "2026-12-07".',
    });
    return z.NEVER;
  }

  return normalized;
});
