import type { z } from "zod";

/**
 * Zod check for `transformResponse` that logs before rethrowing: RTK Query swallows the
 * throw, so a backend contract break would otherwise look like a network error.
 * `context` (the endpoint name) makes the log line findable.
 */
export function parseApiResponse<T>(schema: z.ZodType<T>, raw: unknown, context: string): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    console.error(`${context} response failed validation:`, parsed.error);
    throw parsed.error;
  }
  return parsed.data;
}
