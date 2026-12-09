import { sanitizeReturnPath } from "../url/sanitizeReturnPath";

/** Sign-in page paths and query params, shared by every zone (pages live in the shell). */
export const LOGIN_PATH = "/login";
export const SSO_CALLBACK_PATH = "/auth/sso/callback";

/** Where to go after signing in when no (valid) `returnTo` was given. */
export const DEFAULT_AFTER_SIGN_IN_PATH = "/";

/** Query param carrying "where to go after signing in". */
export const RETURN_TO_PARAM = "returnTo";

/** Query param the backend SSO callback returns (DML's name; unconfirmed, IAM/003 item E). */
export const SSO_CODE_PARAM = "sso_code";

/** Never valid return targets: going back to a sign-in page would loop. */
const SIGN_IN_PATHS = [LOGIN_PATH, SSO_CALLBACK_PATH] as const;

/** A safe after-sign-in destination from an untrusted `returnTo` value. */
export function resolveReturnTo(value: string | null | undefined): string {
  return sanitizeReturnPath(value, DEFAULT_AFTER_SIGN_IN_PATH, SIGN_IN_PATHS);
}

function withReturnTo(path: string, returnTo: string): string {
  if (returnTo === DEFAULT_AFTER_SIGN_IN_PATH) return path;
  const params = new URLSearchParams({ [RETURN_TO_PARAM]: returnTo });
  return `${path}?${params.toString()}`;
}

/** Login page URL carrying where to return after sign-in. */
export function buildLoginPath(returnTo?: string | null): string {
  return withReturnTo(LOGIN_PATH, resolveReturnTo(returnTo));
}

/** SSO callback URL carrying `returnTo`, so the destination survives the SSO round trip. */
export function buildSsoCallbackPath(returnTo?: string | null): string {
  return withReturnTo(SSO_CALLBACK_PATH, resolveReturnTo(returnTo));
}
