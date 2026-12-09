import { z } from "zod";

/**
 * SINGLE SOURCE OF TRUTH for build-time NEXT_PUBLIC_* values shared by every app and
 * by CI - the companion of modules.config.ts (which is the SSOT for ROUTING only).
 * Generated into:
 *   - apps/<app>/.env.example (scripts/generate-infra.ts)
 *   - CI's env vars (scripts/print-env.ts, invoked from ci-frontend.yml)
 *
 * Every app currently needs the exact same values (one shared backend, no
 * staging/production split yet) - if that ever changes, extend this into a map keyed
 * by deployment stage (read from an env var like APP_ENV) rather than guessing ahead
 * of time what the split will look like.
 */
const EnvironmentSchema = z.object({
  NEXT_PUBLIC_API_BASE_URL: z.string().url(),
  // The organisation's default IANA time zone - what dates are shown in until a
  // viewer's own zone is known (their profile, else their browser). Parsed by
  // parseDefaultTimeZone() in packages/core/datetime/defaultTimeZone.ts. Must be a
  // zone the runtime's Intl knows - checked here too, so a typo fails generate-infra/CI.
  NEXT_PUBLIC_DEFAULT_TIME_ZONE: z.string().refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "must be an IANA time zone, e.g. Asia/Ho_Chi_Minh"),
  // Which login methods the login page offers - comma-separated: "sso,password" (both),
  // "sso" or "password" (one of them). Parsed by parseAuthMethods() in
  // packages/core/auth/authMethod.ts. Keep "sso" in sync with the backend's own
  // AZURE_SSO_ENABLED by hand until the backend exposes it (backend ticket IAM/003).
  // Same values as AuthMethodSchema, inlined: this root config file can't import from a
  // package.
  NEXT_PUBLIC_AUTH_METHODS: z
    .string()
    .regex(/^(sso|password)(,(sso|password))*$/, 'e.g. "sso,password", "sso" or "password"'),
  // Whether signed-in pages send an anonymous visitor to the login page (each app's
  // proxy + the client, see packages/core/auth/signInRequirement.ts). "false" only for
  // local UI work without a backend - the backend enforces access either way.
  NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN: z.enum(["true", "false"]),
});

export type SharedEnvironment = z.infer<typeof EnvironmentSchema>;

export const sharedEnvironment: SharedEnvironment = EnvironmentSchema.parse({
  NEXT_PUBLIC_API_BASE_URL: "https://api.archetype-group.com",
  NEXT_PUBLIC_AUTH_METHODS: "sso,password",
  NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN: "true",
  NEXT_PUBLIC_DEFAULT_TIME_ZONE: "Asia/Ho_Chi_Minh",
});

/**
 * SERVER-ONLY runtime values (no NEXT_PUBLIC_ prefix: never in the client bundle, read
 * at request time by server code, so a deployment can change them via the container's
 * environment without a rebuild). Generated into apps/<app>/.env.example only - NOT
 * into CI's env (scripts/print-env.ts), which only needs build-time values.
 */
const ServerEnvironmentSchema = z.object({
  // Lifetime of the HttpOnly refresh-token cookie, in seconds (packages/core/auth/
  // server/sessionServerConfig.ts). 7200 = 120 min, the backend's original design
  // value - TEMPORARY until the backend confirms its real TTL (ticket IAM/003). Must
  // not exceed the backend's real refresh-token lifetime.
  AUTH_REFRESH_TOKEN_TTL_SECONDS: z.number().int().positive(),
  // How many reverse proxies in front of the shell APPEND to X-Forwarded-For (Traefik
  // = 1). The session route reads the client IP that many entries from the RIGHT -
  // everything left of it is client-supplied and spoofable (see sessionServerConfig.ts).
  AUTH_TRUSTED_PROXY_HOPS: z.number().int().min(1).max(10),
  // Extra image origins allowed by the CSP img-src (each app's proxy), space-separated
  // https origins - e.g. the host serving user avatars. Empty = this origin + data: only.
  CSP_IMG_SRC: z.string(),
  // Same, for connect-src (https/wss - e.g. a WebSocket endpoint) and frame-src (https -
  // e.g. https://challenges.cloudflare.com for the Turnstile captcha).
  CSP_CONNECT_SRC: z.string(),
  CSP_FRAME_SRC: z.string(),
});

/**
 * SERVER-ONLY SECRETS - written into apps/<app>/.env.example with an EMPTY value, never
 * a real one (generate one per environment, e.g. `openssl rand -base64 32`, and keep it
 * in the deployment's secret store).
 */
export const SERVER_SECRETS = {
  // Encrypts the sealed access-token cookie Server Components use to call the API as
  // the signed-in user (packages/core/auth/server/sealedToken.ts). At least 32
  // characters; comma-separate several to rotate (the first one encrypts). Unset = SSR
  // fetches anonymously. In Swarm it comes from the auth_cookie_secret Docker secret via
  // AUTH_COOKIE_SECRET_FILE (infra/swarm/*.yml) - never as a plain environment value.
  AUTH_COOKIE_SECRET: "",
} as const;

export type ServerEnvironment = z.infer<typeof ServerEnvironmentSchema>;

export const serverEnvironment: ServerEnvironment = ServerEnvironmentSchema.parse({
  AUTH_REFRESH_TOKEN_TTL_SECONDS: 7200,
  AUTH_TRUSTED_PROXY_HOPS: 1,
  CSP_IMG_SRC: "",
  CSP_CONNECT_SRC: "",
  CSP_FRAME_SRC: "",
});
