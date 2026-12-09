import { isRootRelativePath } from "./safeHref";

/** Longest return path accepted. */
export const MAX_RETURN_PATH_LENGTH = 2048;

// Input resolving to another origin was absolute or protocol-relative: rejected.
const PLACEHOLDER_ORIGIN = "http://return-path.invalid";

/**
 * Untrusted `returnTo` -> same-origin relative path, else `fallback` (blocks open
 * redirects: `//evil.com`, `/\evil.com`, `javascript:`, control chars).
 * `disallowedPaths` (e.g. login, which would loop) match on path only.
 */
export function sanitizeReturnPath(
  value: string | null | undefined,
  fallback: string,
  disallowedPaths: readonly string[] = [],
): string {
  if (!value || value.length > MAX_RETURN_PATH_LENGTH) return fallback;
  if (!isRootRelativePath(value)) return fallback;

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
