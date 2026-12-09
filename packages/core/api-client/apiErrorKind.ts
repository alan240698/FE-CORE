/**
 * What went wrong with an API call, as a small closed set the UI maps to its own
 * localized message - never the backend's raw text. One classification for every
 * module, so "no access" or "service down" reads the same everywhere.
 */
export const API_ERROR_KINDS = [
  "unauthorized",
  "forbidden",
  "notFound",
  "unavailable",
  "unknown",
] as const;

export type ApiErrorKind = (typeof API_ERROR_KINDS)[number];

/** RTK Query's own non-HTTP failures: network down, timeout, unreadable body. */
export const UNREACHABLE_ERROR_STATUSES: ReadonlySet<string> = new Set([
  "FETCH_ERROR",
  "TIMEOUT_ERROR",
  "PARSING_ERROR",
]);

/** HTTP statuses that mean "the service can't answer right now" (retry later). */
export const UNAVAILABLE_HTTP_STATUSES: ReadonlySet<number> = new Set([
  408, 425, 429, 500, 502, 503, 504,
]);

/** The `status` of an RTK Query error (`FetchBaseQueryError` or `SerializedError`). */
export function errorStatusOf(error: unknown): unknown {
  return typeof error === "object" && error !== null && "status" in error
    ? (error as { status: unknown }).status
    : undefined;
}

/** Classifies an RTK Query error (or anything else - unknown shapes are "unknown"). */
export function getApiErrorKind(error: unknown): ApiErrorKind {
  const status = errorStatusOf(error);

  if (typeof status === "number") {
    if (status === 401) return "unauthorized";
    if (status === 403) return "forbidden";
    if (status === 404) return "notFound";
    if (UNAVAILABLE_HTTP_STATUSES.has(status)) return "unavailable";
    return "unknown";
  }

  if (typeof status === "string" && UNREACHABLE_ERROR_STATUSES.has(status)) return "unavailable";
  return "unknown";
}
