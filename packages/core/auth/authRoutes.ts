import { sanitizeReturnPath } from "../url/sanitizeReturnPath";

/**
 * The sign-in pages' URLs and query-param names - ONE place, so the login page, the SSO
 * callback page, a future "redirect anonymous users to login" guard in any zone, and
 * the backend's SSO `return` target all agree. Both pages live in the shell app (it
 * owns the origin's root), so these paths are the same from every zone.
 */
export const LOGIN_PATH = "/login";
export const SSO_CALLBACK_PATH = "/auth/sso/callback";

/** Where to go after signing in when no (valid) `returnTo` was given. */
export const DEFAULT_AFTER_SIGN_IN_PATH = "/";

/** Query param carrying "where to go after signing in". */
export const RETURN_TO_PARAM = "returnTo";

/**
 * Query param the backend's SSO callback hands the browser - the real name used by
 * `SsoController::callback()`'s external flow (`archetype-intranet-new`, DML's working
 * implementation). Still to be confirmed for this app: backend ticket IAM/003 item E.
 */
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

/** The login page's URL, carrying where to come back to (e.g. from a zone that found
 * the session anonymous). */
export function buildLoginPath(returnTo?: string | null): string {
  return withReturnTo(LOGIN_PATH, resolveReturnTo(returnTo));
}

/** The SSO callback page's URL carrying `returnTo` - passed to the backend as the SSO
 * flow's `return` target (see `getSsoStartUrl()`), so the destination survives the
 * round trip through Microsoft. */
export function buildSsoCallbackPath(returnTo?: string | null): string {
  return withReturnTo(SSO_CALLBACK_PATH, resolveReturnTo(returnTo));
}
