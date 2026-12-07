/**
 * Minimal, dependency-free cookie helpers for the session route handlers - plain
 * `Request`/`Response` headers in and out, so the handlers stay framework-agnostic and
 * unit-testable without Next.js.
 */

export interface CookieOptions {
  maxAgeSeconds: number;
  secure: boolean;
}

/**
 * The refresh-token cookie's name. `__Host-` (MDN/OWASP's strictest form) makes the
 * browser itself refuse the cookie unless it is `Secure`, `Path=/` and has no
 * `Domain` - i.e. locked to this exact origin, unreachable from any subdomain. The
 * prefix REQUIRES `Secure`, so plain-HTTP local development uses the unprefixed name.
 */
export const SESSION_COOKIE_BASE_NAME = "archetype-rt";

export function getSessionCookieName(secure: boolean): string {
  return secure ? `__Host-${SESSION_COOKIE_BASE_NAME}` : SESSION_COOKIE_BASE_NAME;
}

/** True for either variant of the session cookie's name - lets other server code
 * (e.g. `serverFetch`) make sure it never forwards the refresh token anywhere. */
export function isSessionCookieName(name: string): boolean {
  return name === SESSION_COOKIE_BASE_NAME || name === `__Host-${SESSION_COOKIE_BASE_NAME}`;
}

/**
 * `Set-Cookie` value for the refresh token: `HttpOnly` (no JavaScript can read it),
 * `SameSite=Strict` (never sent on a cross-site request), `Path=/` (every zone of this
 * origin), no `Domain` (this host only). RFC 10017 §6.1.3.2 + OWASP's recommended
 * session-cookie configuration.
 */
export function serializeSessionCookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  const attributes = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${options.maxAgeSeconds}`,
  ];
  if (options.secure) attributes.push("Secure");
  return attributes.join("; ");
}

/** `Set-Cookie` value that deletes the cookie (same name/path/flags, `Max-Age=0`). */
export function serializeExpiredSessionCookie(name: string, secure: boolean): string {
  return serializeSessionCookie(name, "", { maxAgeSeconds: 0, secure });
}

/** Reads one cookie's value out of a `Cookie` request header. */
export function readCookie(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;

    const raw = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  return null;
}

/** The `Cookie` header with every session-cookie variant removed. */
export function withoutSessionCookies(cookieHeader: string): string {
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !isSessionCookieName(part.split("=")[0]?.trim() ?? ""))
    .join("; ");
}
