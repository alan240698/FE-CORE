/**
 * What went wrong with a sign-in attempt, as a small closed set the UI maps to its own
 * localized message (via a `Record<AuthErrorKind, string>`) - never the backend's raw
 * text, whose language/wording the UI doesn't control.
 */
export const AUTH_ERROR_KINDS = [
  "invalidCredentials",
  "tooManyAttempts",
  "unavailable",
  "unknown",
] as const;

export type AuthErrorKind = (typeof AUTH_ERROR_KINDS)[number];

/** RTK Query's own non-HTTP failure statuses (network down, timeout, bad JSON). */
const UNREACHABLE_STATUSES = new Set(["FETCH_ERROR", "TIMEOUT_ERROR", "PARSING_ERROR"]);

const INVALID_CREDENTIALS_STATUSES = new Set([400, 401, 403, 422]);
const UNAVAILABLE_STATUSES = new Set([500, 502, 503, 504]);

function statusOf(error: unknown): unknown {
  return typeof error === "object" && error !== null && "status" in error
    ? (error as { status: unknown }).status
    : undefined;
}

/**
 * Classifies an error from `useLoginMutation()`/`useExchangeSsoMutation()` (RTK Query's
 * `FetchBaseQueryError` or `SerializedError`). The session route relays the backend's
 * own status (wrong password -> 401/422, throttled -> 429) and answers 503 when Laravel
 * is unreachable (`server/sessionHandler.ts`).
 */
export function getAuthErrorKind(error: unknown): AuthErrorKind {
  const status = statusOf(error);

  if (typeof status === "number") {
    if (INVALID_CREDENTIALS_STATUSES.has(status)) return "invalidCredentials";
    if (status === 429) return "tooManyAttempts";
    if (UNAVAILABLE_STATUSES.has(status)) return "unavailable";
    return "unknown";
  }

  if (typeof status === "string" && UNREACHABLE_STATUSES.has(status)) return "unavailable";
  return "unknown";
}
