import { z } from "zod";
import {
  CSP_SOURCE_PROTOCOLS,
  assertDisjointEnvNames,
  assertEnvRecord,
  booleanString,
  commaListOf,
  httpsBaseUrl,
  ianaTimeZone,
  originList,
  parseConfig,
  unsetSecret,
} from "./config/schemas";

/**
 * Single source of truth for every app's environment values. scripts/generate-infra.ts
 * writes them into each app's .env.example, Dockerfile and Swarm stack;
 * scripts/print-env.ts feeds the build-time ones to CI.
 *
 * One shared backend today, so every app gets the same values. If staging and
 * production ever diverge, key these objects by stage (e.g. APP_ENV) at that point.
 */

const SOURCE = "environments.config.ts";

// -----------------------------------------------------------------------------
// Build-time, public: inlined into the browser bundle (NEXT_PUBLIC_*)
// -----------------------------------------------------------------------------

/** Login methods the login page may offer (same values as core's AuthMethodSchema). */
const AUTH_METHODS = ["sso", "password"] as const;

const SharedEnvironmentSchema = z
  .object({
    /** The API origin (+ optional path). https only; local dev overrides it in .env.local. */
    NEXT_PUBLIC_API_BASE_URL: httpsBaseUrl,
    /** Default zone for dates until the viewer's own is known (core/datetime). */
    NEXT_PUBLIC_DEFAULT_TIME_ZONE: ianaTimeZone,
    /** "sso,password", "sso" or "password". Keep "sso" in step with the backend's
     * AZURE_SSO_ENABLED until it exposes that itself (backend ticket IAM/003). */
    NEXT_PUBLIC_AUTH_METHODS: commaListOf(AUTH_METHODS),
    /** Send anonymous visitors to the login page. "false" only for local UI work - the
     * backend authorizes every API call either way. */
    NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN: booleanString,
  })
  .strict();

export type SharedEnvironment = z.infer<typeof SharedEnvironmentSchema>;

/** Stand-in (RFC 2606 reserved domain): real hosts are never committed. Enough for
 * .env.example, tests and CI builds, which never call the API. */
export const PLACEHOLDER_API_BASE_URL = "https://api.example.com";

export const sharedEnvironment: SharedEnvironment = parseConfig(SOURCE, SharedEnvironmentSchema, {
  NEXT_PUBLIC_API_BASE_URL: PLACEHOLDER_API_BASE_URL,
  NEXT_PUBLIC_AUTH_METHODS: "sso,password",
  NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN: "true",
  NEXT_PUBLIC_DEFAULT_TIME_ZONE: "Asia/Ho_Chi_Minh",
});

/** Build-time values whose committed default is only a placeholder: a Docker image build
 * must pass the real one (`--build-arg NAME=...`) or it fails. */
export const DEPLOYMENT_BUILD_ARGS: readonly (keyof SharedEnvironment)[] = [
  "NEXT_PUBLIC_API_BASE_URL",
];

// -----------------------------------------------------------------------------
// Runtime, server-only: read by server code; a deployment changes them without a rebuild
// -----------------------------------------------------------------------------

/** Refresh-token cookie lifetime cap; the backend's own TTL must be at least this. */
const MAX_REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;
/** Reverse proxies that append to X-Forwarded-For (Traefik = 1). */
const MAX_TRUSTED_PROXY_HOPS = 10;

const ServerEnvironmentSchema = z
  .object({
    /** HttpOnly refresh-token cookie lifetime (core/auth/server/sessionServerConfig).
     * 7200 = the backend's design value, until it confirms the real TTL (IAM/003). */
    AUTH_REFRESH_TOKEN_TTL_SECONDS: z.number().int().positive().max(MAX_REFRESH_TOKEN_TTL_SECONDS),
    /** The client IP is read this many X-Forwarded-For entries from the right; entries
     * further left are client-supplied and spoofable. */
    AUTH_TRUSTED_PROXY_HOPS: z.number().int().min(1).max(MAX_TRUSTED_PROXY_HOPS),
    /** Extra CSP origins, space-separated (parsed once per server start by the proxy):
     * images (e.g. the avatar host), connections (https/wss), frames (e.g. Turnstile). */
    CSP_IMG_SRC: originList(CSP_SOURCE_PROTOCOLS.CSP_IMG_SRC),
    CSP_CONNECT_SRC: originList(CSP_SOURCE_PROTOCOLS.CSP_CONNECT_SRC),
    CSP_FRAME_SRC: originList(CSP_SOURCE_PROTOCOLS.CSP_FRAME_SRC),
  })
  .strict();

export type ServerEnvironment = z.infer<typeof ServerEnvironmentSchema>;

export const serverEnvironment: ServerEnvironment = parseConfig(SOURCE, ServerEnvironmentSchema, {
  AUTH_REFRESH_TOKEN_TTL_SECONDS: 7200,
  AUTH_TRUSTED_PROXY_HOPS: 1,
  CSP_IMG_SRC: "",
  CSP_CONNECT_SRC: "",
  CSP_FRAME_SRC: "",
});

// -----------------------------------------------------------------------------
// Secrets: listed with an EMPTY value; real ones live in the deployment's secret store
// -----------------------------------------------------------------------------

const ServerSecretsSchema = z
  .object({
    /** Encrypts the sealed access-token cookie (core/auth/server/sealedToken). 32+
     * characters; comma-separate several to rotate (the first encrypts). Generate with
     * `openssl rand -base64 32`. In Swarm it comes from the auth_cookie_secret Docker
     * secret via AUTH_COOKIE_SECRET_FILE - never as a plain environment value. */
    AUTH_COOKIE_SECRET: unsetSecret,
  })
  .strict();

export const SERVER_SECRETS = parseConfig(SOURCE, ServerSecretsSchema, {
  AUTH_COOKIE_SECRET: "",
});

assertEnvRecord(SOURCE, "public", sharedEnvironment);
assertEnvRecord(SOURCE, "server", serverEnvironment);
assertEnvRecord(SOURCE, "server", SERVER_SECRETS);
assertDisjointEnvNames({ sharedEnvironment, serverEnvironment, SERVER_SECRETS });
