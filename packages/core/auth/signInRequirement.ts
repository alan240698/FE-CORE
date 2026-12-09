/** Used when `NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN` is unset - same as environments.config.ts. */
export const DEFAULT_REQUIRE_SIGN_IN = true;

/**
 * Parses `NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN`. Throws on anything but "true"/"false": a typo
 * must fail the build, not silently drop (or add) the sign-in redirect.
 */
export function parseRequireSignIn(value: string | undefined): boolean {
  if (value === undefined || value === "") return DEFAULT_REQUIRE_SIGN_IN;
  if (value === "true") return true;
  if (value === "false") return false;
  throw new Error(`NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN must be "true" or "false", got "${value}".`);
}

/**
 * Whether signed-in pages send an anonymous visitor to the login page (the proxy checks
 * the session cookie, `useRedirectWhenSignedOut()` catches a session that ends later).
 * A UX rule, not the security boundary: the backend authorizes every API call itself.
 */
export const requireSignIn = parseRequireSignIn(process.env.NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN);
