import { errorStatusOf, getApiErrorKind } from "../api-client/apiErrorKind";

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

/** On a sign-in call, these mean the credentials (or code) were rejected. */
const INVALID_CREDENTIALS_STATUSES: ReadonlySet<number> = new Set([400, 401, 403, 422]);

/**
 * Classifies a login/SSO mutation error. The session route relays the backend status
 * (401/422 wrong password, 429 throttled) and answers 503 when Laravel is unreachable.
 */
export function getAuthErrorKind(error: unknown): AuthErrorKind {
  const status = errorStatusOf(error);

  if (typeof status === "number" && INVALID_CREDENTIALS_STATUSES.has(status)) {
    return "invalidCredentials";
  }
  if (status === 429) return "tooManyAttempts";
  return getApiErrorKind(error) === "unavailable" ? "unavailable" : "unknown";
}
