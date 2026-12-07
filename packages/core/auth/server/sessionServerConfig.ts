import { z } from "zod";
import { getSessionCookieName } from "./cookies";

/**
 * TEMPORARY default, pending backend confirmation (ticket IAM/003): 120 minutes - the
 * refresh-token lifetime written in the backend's own original JWT design
 * (`docs/dml/jwt-auth-design.md`: "120 phút refresh token single-use xoay vòng"). Change
 * it per deployment with `AUTH_REFRESH_TOKEN_TTL_SECONDS` (generated into every app's
 * `.env.example` from `environments.config.ts`) - no rebuild needed, it's read at
 * request time on the server.
 *
 * It must not EXCEED the backend's real refresh-token lifetime (the cookie would
 * outlive a token the backend no longer accepts - harmless but pointless: the next
 * refresh just fails and clears it). Shorter is safe (users re-login sooner).
 */
export const DEFAULT_REFRESH_TOKEN_TTL_SECONDS = 7200;

/** Upper bound for one server-to-server call from a session route handler to Laravel. */
export const SESSION_UPSTREAM_TIMEOUT_MS = 10_000;

const SessionServerEnvSchema = z.object({
  AUTH_REFRESH_TOKEN_TTL_SECONDS: z.coerce
    .number()
    .int()
    .positive()
    .default(DEFAULT_REFRESH_TOKEN_TTL_SECONDS),
});

export interface SessionServerConfig {
  refreshTokenTtlSeconds: number;
  /** `Secure` cookies (+ the `__Host-` prefix). Off only for local plain-HTTP dev. */
  secureCookies: boolean;
  cookieName: string;
  upstreamTimeoutMs: number;
}

/**
 * Read per request (cheap), not at module load: the value must stay changeable per
 * deployment via the container's environment, the same reason `apps/shell/proxy.ts`
 * reads its env at request time. An invalid value (e.g. `AUTH_REFRESH_TOKEN_TTL_SECONDS=abc`)
 * throws - a misconfiguration should fail loudly, not silently fall back.
 */
export function getSessionServerConfig(): SessionServerConfig {
  const env = SessionServerEnvSchema.parse({
    AUTH_REFRESH_TOKEN_TTL_SECONDS: process.env.AUTH_REFRESH_TOKEN_TTL_SECONDS,
  });
  const secureCookies = process.env.NODE_ENV === "production";

  return {
    refreshTokenTtlSeconds: env.AUTH_REFRESH_TOKEN_TTL_SECONDS,
    secureCookies,
    cookieName: getSessionCookieName(secureCookies),
    upstreamTimeoutMs: SESSION_UPSTREAM_TIMEOUT_MS,
  };
}
