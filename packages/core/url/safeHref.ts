// Control chars: browsers strip tab/newline, so "/\t/evil.com" could pass a "starts with /" check.
// eslint-disable-next-line no-control-regex
export const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/;

const EXTERNAL_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

/** Same-origin path: exactly one leading "/" ("//host" and "/\host" are other hosts), no control chars. */
export function isRootRelativePath(value: string): boolean {
  return (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.startsWith("/\\") &&
    !CONTROL_CHARACTERS.test(value)
  );
}

/**
 * Whether an untrusted link (API, CMS) is safe for `href`: a same-origin path or an
 * http(s) URL only (OWASP XSS Prevention: protocol allow-list).
 */
export function isSafeHref(value: string): boolean {
  if (isRootRelativePath(value)) return true;
  if (CONTROL_CHARACTERS.test(value)) return false;

  try {
    return EXTERNAL_PROTOCOLS.has(new URL(value).protocol);
  } catch {
    return false;
  }
}
