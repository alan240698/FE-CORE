/** Dependency-free cookie helpers, so the session handlers are testable without Next.js. */

export interface CookieOptions {
  maxAgeSeconds: number;
  secure: boolean;
}

/**
 * Refresh-token cookie name. The `__Host-` prefix (MDN/OWASP) locks it to this origin
 * (`Secure`, `Path=/`, no `Domain`); it requires `Secure`, so plain-HTTP dev drops it.
 */
export const SESSION_COOKIE_BASE_NAME = "archetype-rt";

/** Sealed access-token cookie for Server Components; same `__Host-` rules. */
export const ACCESS_COOKIE_BASE_NAME = "archetype-at";

function hostCookieName(baseName: string, secure: boolean): string {
  return secure ? `__Host-${baseName}` : baseName;
}

export function getSessionCookieName(secure: boolean): string {
  return hostCookieName(SESSION_COOKIE_BASE_NAME, secure);
}

export function getAccessCookieName(secure: boolean): string {
  return hostCookieName(ACCESS_COOKIE_BASE_NAME, secure);
}

/**
 * Session `Set-Cookie`: `HttpOnly` (no JS), `SameSite=Strict` (no cross-site sends),
 * `Path=/` (every zone), no `Domain` (this host only). RFC 10017 §6.1.3.2, OWASP.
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

/** `Set-Cookie` that deletes the cookie (`Max-Age=0`). */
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
