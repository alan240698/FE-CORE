import { getSsoStartUrl } from "./authSession";
import { buildSsoCallbackPath } from "./authRoutes";

/**
 * Leaves the sign-in page for an already-sanitized path. Full page load, not
 * `router.push()`: the target may be another zone. `replace` so Back skips the login page.
 */
export function navigateAfterSignIn(path: string): void {
  window.location.replace(path);
}

/** Starts SSO via the backend, returning to the callback page. `assign` so Back works. */
export function startSsoSignIn(returnTo: string): void {
  window.location.assign(getSsoStartUrl(buildSsoCallbackPath(returnTo)));
}
