import { z } from "zod";
import { isInstantString, normalizeCalendarDate } from "./parse";

/**
 * The ONLY Zod schemas for date fields in API responses - every module's schema uses
 * these (ESLint blocks `z.string().datetime()` elsewhere), so the whole app agrees on
 * what a valid date from the backend is (backend ticket 6).
 */

/** One moment in time: RFC 3339 WITH a zone ("...Z" or "...+07:00"). A string without
 * a zone is rejected - its meaning would depend on the machine reading it. */
export const InstantSchema = z.string().refine(isInstantString, {
  message: 'Expected an RFC 3339 timestamp with a time zone, e.g. "2026-12-07T03:00:00Z".',
});

/** A day on the calendar, output as canonical "YYYY-MM-DD". Also accepts Laravel's
 * legacy midnight-UTC form of a `date` cast ("2026-12-07T00:00:00.000000Z") and keeps
 * its date part as written - until backend ticket 6B sends plain dates. */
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
