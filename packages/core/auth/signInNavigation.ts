import { getSsoStartUrl } from "./authSession";
import { buildSsoCallbackPath } from "./authRoutes";

/**
 * Leaves the sign-in page for `path` (an already-sanitized same-origin path - see
 * `resolveReturnTo()`). Always a FULL page load, never `router.push()`: the destination
 * may be another Multi-Zones app (a cross-zone link must be a hard navigation), and a
 * fresh load restores the session from the HttpOnly cookie anyway. `replace`, so Back
 * doesn't land on the login/callback page again.
 */
export function navigateAfterSignIn(path: string): void {
  window.location.replace(path);
}

/** Starts SSO: hands the browser to the backend's SSO start route, asking it to come
 * back to the SSO callback page (which then finishes the sign-in and goes to
 * `returnTo`). `assign`, so Back returns to the login page if the user changes their mind. */
export function startSsoSignIn(returnTo: string): void {
  window.location.assign(getSsoStartUrl(buildSsoCallbackPath(returnTo)));
}
