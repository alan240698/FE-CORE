import { z } from "zod";
import { getAccessCookieName, getSessionCookieName } from "./cookies";
import { parseCookieSecrets } from "./sealedToken";
import { readSecret } from "./secretSource";

/**
 * 120 min, the backend's designed refresh-token lifetime (unconfirmed: IAM/003).
 * Override with `AUTH_REFRESH_TOKEN_TTL_SECONDS`. Must not exceed the backend's real
 * lifetime; shorter is safe.
 */
export const DEFAULT_REFRESH_TOKEN_TTL_SECONDS = 7200;

/**
 * Reverse proxies that append to `X-Forwarded-For` (Traefik = 1). The client IP is this
 * many entries from the right; entries further left are client-forgeable (MDN).
 * Next.js adds no hop. Override with `AUTH_TRUSTED_PROXY_HOPS`.
 */
export const DEFAULT_TRUSTED_PROXY_HOPS = 1;

/** Sealed access-token cookie lifetime when the token carries no readable `exp`. */
export const DEFAULT_ACCESS_COOKIE_MAX_AGE_SECONDS = 300;

/** Timeout for one session-route call to Laravel. */
export const SESSION_UPSTREAM_TIMEOUT_MS = 10_000;

/** Larger session request bodies are rejected before parsing (a login is < 1 KB). */
export const MAX_SESSION_REQUEST_BODY_BYTES = 4096;

const SessionServerEnvSchema = z.object({
  AUTH_REFRESH_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_REFRESH_TOKEN_TTL_SECONDS),
  AUTH_TRUSTED_PROXY_HOPS: z.coerce
    .number()
    .int()
    .min(1)
    .max(10)
    .default(DEFAULT_TRUSTED_PROXY_HOPS),
});

export interface SessionServerConfig {
  refreshTokenTtlSeconds: number;
  /** `Secure` cookies (+ the `__Host-` prefix). Off only for local plain-HTTP dev. */
  secureCookies: boolean;
  cookieName: string;
  /** Sealed access-token cookie name. */
  accessCookieName: string;
  /** `AUTH_COOKIE_SECRET` list (first seals). Empty = no sealed cookie; Server
   * Components fetch anonymously. */
  cookieSecrets: string[];
  upstreamTimeoutMs: number;
  trustedProxyHops: number;
  maxRequestBodyBytes: number;
}

/**
 * Read per request so the container env can change it without a rebuild. Throws on an
 * invalid value: misconfiguration must fail loudly.
 */
export function getSessionServerConfig(): SessionServerConfig {
  const env = SessionServerEnvSchema.parse({
    AUTH_REFRESH_TOKEN_TTL_SECONDS: process.env.AUTH_REFRESH_TOKEN_TTL_SECONDS,
    AUTH_TRUSTED_PROXY_HOPS: process.env.AUTH_TRUSTED_PROXY_HOPS,
  });
  const secureCookies = process.env.NODE_ENV === "production";

  return {
    refreshTokenTtlSeconds: env.AUTH_REFRESH_TOKEN_TTL_SECONDS,
    secureCookies,
    cookieName: getSessionCookieName(secureCookies),
    accessCookieName: getAccessCookieName(secureCookies),
    cookieSecrets: parseCookieSecrets(readSecret("AUTH_COOKIE_SECRET")),
    upstreamTimeoutMs: SESSION_UPSTREAM_TIMEOUT_MS,
    trustedProxyHops: env.AUTH_TRUSTED_PROXY_HOPS,
    maxRequestBodyBytes: MAX_SESSION_REQUEST_BODY_BYTES,
  };
}
