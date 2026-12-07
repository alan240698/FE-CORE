/** Longest return path accepted - a real in-app path never comes close. */
export const MAX_RETURN_PATH_LENGTH = 2048;

// Resolves relative paths only; any input that resolves to a DIFFERENT origin than
// this placeholder came from an absolute or protocol-relative URL and is rejected.
const PLACEHOLDER_ORIGIN = "http://return-path.invalid";

// ASCII control characters (incl. tab/newline, which browsers strip from URLs - a
// classic way to smuggle "/\t/evil.com" past a naive "starts with /" check).
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

/**
 * Turns an untrusted "where to go next" value (a `returnTo` query param, anything a user
 * can hand-edit or an attacker can put in a link) into a SAME-ORIGIN relative path, or
 * `fallback` when it isn't one. Blocks open redirects
 * (`.claude/rules/api-and-security.md` #12): `https://evil.com`, `//evil.com`,
 * `/\evil.com`, `javascript:...`, and control-character tricks all fall back.
 *
 * `disallowedPaths`: paths that must never be a return target (e.g. the login page
 * itself, which would loop) - matched on the path only, ignoring query/hash.
 */
export function sanitizeReturnPath(
  value: string | null | undefined,
  fallback: string,
  disallowedPaths: readonly string[] = [],
): string {
  if (!value || value.length > MAX_RETURN_PATH_LENGTH) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (CONTROL_CHARACTERS.test(value)) return fallback;

  let url: URL;
  try {
    url = new URL(value, PLACEHOLDER_ORIGIN);
  } catch {
    return fallback;
  }

  if (url.origin !== PLACEHOLDER_ORIGIN) return fallback;
  if (disallowedPaths.includes(url.pathname)) return fallback;

  return `${url.pathname}${url.search}${url.hash}`;
}
