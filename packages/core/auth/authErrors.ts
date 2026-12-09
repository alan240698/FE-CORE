/**
 * Sign-in failure kinds. The UI maps each to its own localized message, never the
 * backend's raw text.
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
 * Classifies a login/SSO mutation error. The session route relays the backend status
 * (401/422 wrong password, 429 throttled) and answers 503 when Laravel is unreachable.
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
