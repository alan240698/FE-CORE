import { z } from "zod";
import { ApiErrorEnvelopeSchema } from "../../api-client/apiEnvelope";
import { apiBaseUrl } from "../../api-client/apiBaseUrl";
import { AUTH_API_BASE } from "../authApiBase";
import type { AuthMethod } from "../authMethod";
import {
  SESSION_CSRF_HEADER,
  SESSION_CSRF_VALUE,
  isSessionAction,
  toSessionPayload,
} from "../sessionContract";
import type { SessionAction } from "../sessionContract";
import { TokenEnvelopeSchema } from "../tokenResponseSchema";
import { readCookie, serializeExpiredSessionCookie, serializeSessionCookie } from "./cookies";
import { readJwtExpiry, sealToken } from "./sealedToken";
import {
  DEFAULT_ACCESS_COOKIE_MAX_AGE_SECONDS,
  getSessionServerConfig,
} from "./sessionServerConfig";
import type { SessionServerConfig } from "./sessionServerConfig";

/**
 * Server half of the session (RFC 10017 §6.2 Token-Mediating Backend): calls Laravel
 * server-to-server, keeps the refresh token in an HttpOnly cookie, returns only the
 * access token. Framework-agnostic. Laravel paths are unconfirmed (IAM/002, IAM/003).
 */

export const SESSION_ERROR_CODES = {
  unknownAction: "session_unknown_action",
  methodNotAllowed: "session_method_not_allowed",
  csrfRejected: "session_csrf_rejected",
  invalidBody: "session_invalid_body",
  bodyTooLarge: "session_body_too_large",
  noSession: "session_none",
  upstreamUnavailable: "session_upstream_unavailable",
  upstreamInvalidResponse: "session_upstream_invalid_response",
} as const;

type SessionErrorCode = (typeof SESSION_ERROR_CODES)[keyof typeof SESSION_ERROR_CODES];

/** Laravel path of each upstream call, relative to `AUTH_API_BASE`. */
const UPSTREAM_PATHS = {
  login: "login",
  ssoExchange: "sso/exchange",
  refresh: "refresh",
  logout: "logout",
} as const;

/** "Try again later", not "token dead": must not clear the cookie on a rate limit. */
const RETRYABLE_UPSTREAM_STATUSES: ReadonlySet<number> = new Set([408, 425, 429]);

const LoginBodySchema = z.object({
  email: z.string().min(1).max(255),
  password: z.string().min(1).max(255),
});

const SsoExchangeBodySchema = z.object({
  code: z.string().min(1).max(255),
});

interface ActionContext {
  request: Request;
  config: SessionServerConfig;
}

type ActionHandler = (context: ActionContext) => Promise<Response>;

// -----------------------------------------------------------------------------
// Responses
// -----------------------------------------------------------------------------

const NO_STORE_HEADERS = {
  "cache-control": "no-store",
  "content-type": "application/json",
} as const;

function jsonResponse(status: number, body: unknown, setCookies: readonly string[] = []): Response {
  const headers = new Headers(NO_STORE_HEADERS);
  for (const cookie of setCookies) headers.append("set-cookie", cookie);
  return new Response(JSON.stringify(body), { status, headers });
}

/** Laravel's `apiError()` envelope, so the UI handles one error shape. */
function errorResponse(
  status: number,
  code: SessionErrorCode,
  message: string,
  setCookies?: readonly string[],
): Response {
  return jsonResponse(
    status,
    { data: null, request_id: crypto.randomUUID(), errors: [{ code, field: null, message }] },
    setCookies,
  );
}

/** Expires both the refresh and sealed access-token cookies. */
function clearedCookies(config: SessionServerConfig): string[] {
  return [
    serializeExpiredSessionCookie(config.cookieName, config.secureCookies),
    serializeExpiredSessionCookie(config.accessCookieName, config.secureCookies),
  ];
}

/** RFC 6265 §6.1: the smallest per-cookie size every browser must support. */
const MAX_COOKIE_BYTES = 4096;

let warnedMissingSecret = false;

/**
 * Sealed access-token cookie for `serverFetch`, or `null` without `AUTH_COOKIE_SECRET`.
 * Never outlives the token or the refresh cookie.
 */
async function sealedAccessCookie(
  accessToken: string,
  config: SessionServerConfig,
): Promise<string | null> {
  const [secret] = config.cookieSecrets;
  if (!secret) {
    if (!warnedMissingSecret) {
      warnedMissingSecret = true;
      console.warn("AUTH_COOKIE_SECRET is not set - Server Components will fetch anonymously.");
    }
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  const exp = readJwtExpiry(accessToken) ?? now + DEFAULT_ACCESS_COOKIE_MAX_AGE_SECONDS;
  const maxAgeSeconds = Math.min(exp - now, config.refreshTokenTtlSeconds);
  if (maxAgeSeconds <= 0) return null;

  const cookie = serializeSessionCookie(
    config.accessCookieName,
    await sealToken(accessToken, exp, secret),
    {
      maxAgeSeconds,
      secure: config.secureCookies,
    },
  );
  // Browsers silently drop a cookie over the limit - fail visibly instead.
  if (cookie.length > MAX_COOKIE_BYTES) {
    console.error(
      "Sealed access-token cookie exceeds 4096 bytes - not set; SSR fetches anonymously.",
    );
    return null;
  }
  return cookie;
}

// -----------------------------------------------------------------------------
// Request checks
// -----------------------------------------------------------------------------

/**
 * CSRF defense (RFC 10017 §6.1.3.3): custom header (needs a preflight we never approve)
 * AND `Origin` matching the host. `SameSite=Strict` is a 3rd layer, not relied on alone.
 */
function isTrustedSameOriginRequest(request: Request): boolean {
  if (request.headers.get(SESSION_CSRF_HEADER) !== SESSION_CSRF_VALUE) return false;

  const origin = request.headers.get("origin");
  if (!origin) return false;

  // Behind proxies `Host` may be internal; the public host is the first `X-Forwarded-Host`.
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ?? request.headers.get("host");
  if (!host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

const BODY_TOO_LARGE = Symbol("bodyTooLarge");

/**
 * JSON body, `undefined` if invalid, or `BODY_TOO_LARGE`. Size is checked on
 * `Content-Length` and again on the actual text (the header can lie).
 */
async function readJsonBody(
  request: Request,
  maxBytes: number,
): Promise<unknown | typeof BODY_TOO_LARGE> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return BODY_TOO_LARGE;

  let text: string;
  try {
    text = await request.text();
  } catch {
    return undefined;
  }
  if (new TextEncoder().encode(text).byteLength > maxBytes) return BODY_TOO_LARGE;

  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Client IP, forwarded so backend per-IP throttling still works (backend must trust it
 * only from us: IAM/003). Read `trustedProxyHops` from the RIGHT of `X-Forwarded-For`:
 * left entries are client-forged and would bypass the throttle. A chain shorter than the
 * hops is untrusted, so nothing is forwarded.
 */
function clientIp(request: Request, trustedProxyHops: number): string | null {
  const chain = (request.headers.get("x-forwarded-for") ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  if (chain.length === 0) {
    const realIp = request.headers.get("x-real-ip")?.trim();
    if (!realIp) return null;
    return realIp;
  }
  return chain[chain.length - trustedProxyHops] ?? null;
}

// -----------------------------------------------------------------------------
// Upstream (Laravel)
// -----------------------------------------------------------------------------

/** One server-to-server call to Laravel. Throws on a network error or timeout. */
async function callUpstream(
  path: string,
  body: unknown,
  { request, config }: ActionContext,
): Promise<Response> {
  const headers = new Headers({ "content-type": "application/json", accept: "application/json" });

  const ip = clientIp(request, config.trustedProxyHops);
  if (ip) headers.set("x-forwarded-for", ip);

  const authorization = request.headers.get("authorization");
  if (authorization) headers.set("authorization", authorization);

  return fetch(`${apiBaseUrl}${AUTH_API_BASE}/${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(config.upstreamTimeoutMs),
  });
}

/** Relays Laravel's error status and envelope fields only, dropping anything else
 * (stack traces, SQL, paths). A non-envelope body is replaced. */
async function relayUpstreamError(upstream: Response): Promise<Response> {
  const parsed = ApiErrorEnvelopeSchema.safeParse(await upstream.json().catch(() => null));
  if (parsed.success) return jsonResponse(upstream.status, parsed.data);
  return errorResponse(
    upstream.status,
    SESSION_ERROR_CODES.upstreamInvalidResponse,
    "The authentication service returned an unreadable error.",
  );
}

/** Access token to the browser (and sealed cookie); refresh token only in an HttpOnly
 * cookie, never in the body. */
async function issueSession(
  upstream: Response,
  { config }: ActionContext,
  loginMethod?: AuthMethod,
): Promise<Response> {
  const raw: unknown = await upstream.json().catch(() => null);
  const parsed = TokenEnvelopeSchema.safeParse(raw);

  if (!parsed.success) {
    console.error("Session upstream response failed validation:", parsed.error);
    return errorResponse(
      502,
      SESSION_ERROR_CODES.upstreamInvalidResponse,
      "The authentication service returned an unexpected response.",
    );
  }

  const tokens = parsed.data.data;
  const refreshCookie = serializeSessionCookie(config.cookieName, tokens.refresh_token, {
    maxAgeSeconds: config.refreshTokenTtlSeconds,
    secure: config.secureCookies,
  });
  // No secret: expire any old sealed cookie so SSR never uses a previous session's token.
  const accessCookie =
    (await sealedAccessCookie(tokens.token, config)) ??
    serializeExpiredSessionCookie(config.accessCookieName, config.secureCookies);

  return jsonResponse(200, toSessionPayload(tokens, loginMethod), [refreshCookie, accessCookie]);
}

function upstreamUnavailable(err: unknown): Response {
  console.error("Session upstream call failed:", err);
  return errorResponse(
    503,
    SESSION_ERROR_CODES.upstreamUnavailable,
    "The authentication service is unreachable. Please try again.",
  );
}

// -----------------------------------------------------------------------------
// Actions
// -----------------------------------------------------------------------------

/** Shared by login and sso-exchange. */
function credentialExchange<TBody>(
  schema: z.ZodType<TBody>,
  upstreamPath: string,
  loginMethod: AuthMethod,
): ActionHandler {
  return async (context) => {
    const body = await readJsonBody(context.request, context.config.maxRequestBodyBytes);
    if (body === BODY_TOO_LARGE) {
      return errorResponse(413, SESSION_ERROR_CODES.bodyTooLarge, "Request body too large.");
    }

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(400, SESSION_ERROR_CODES.invalidBody, "Invalid request body.");
    }

    let upstream: Response;
    try {
      upstream = await callUpstream(upstreamPath, parsed.data, context);
    } catch (err) {
      return upstreamUnavailable(err);
    }

    if (!upstream.ok) return relayUpstreamError(upstream);
    return issueSession(upstream, context, loginMethod);
  };
}

const refresh: ActionHandler = async (context) => {
  const { request, config } = context;
  const refreshToken = readCookie(request.headers.get("cookie"), config.cookieName);

  if (!refreshToken) {
    return errorResponse(401, SESSION_ERROR_CODES.noSession, "No session.", clearedCookies(config));
  }

  let upstream: Response;
  try {
    upstream = await callUpstream(UPSTREAM_PATHS.refresh, { refresh_token: refreshToken }, context);
  } catch (err) {
    // A network blip is not a logout: keep the cookie.
    return upstreamUnavailable(err);
  }

  if (RETRYABLE_UPSTREAM_STATUSES.has(upstream.status)) {
    // Throttled/timed out: the token may be fine, keep the cookie.
    return upstreamUnavailable(`HTTP ${upstream.status}`);
  }
  if (upstream.status >= 400 && upstream.status < 500) {
    // Token rejected (expired, revoked, reused): session over, drop the cookie.
    return errorResponse(
      401,
      SESSION_ERROR_CODES.noSession,
      "Session expired.",
      clearedCookies(config),
    );
  }
  if (!upstream.ok) return upstreamUnavailable(`HTTP ${upstream.status}`);

  // Login method inferred from the user record.
  return issueSession(upstream, context);
};

const logout: ActionHandler = async (context) => {
  const { request, config } = context;
  const refreshToken = readCookie(request.headers.get("cookie"), config.cookieName);

  if (refreshToken) {
    // Best-effort revoke on the backend; the local session ends regardless.
    try {
      await callUpstream(UPSTREAM_PATHS.logout, { refresh_token: refreshToken }, context);
    } catch (err) {
      console.error("Session logout upstream call failed:", err);
    }
  }

  const headers = new Headers({ "cache-control": "no-store" });
  for (const cookie of clearedCookies(config)) headers.append("set-cookie", cookie);
  return new Response(null, { status: 204, headers });
};

const ACTION_HANDLERS: Record<SessionAction, ActionHandler> = {
  login: credentialExchange(LoginBodySchema, UPSTREAM_PATHS.login, "password"),
  "sso-exchange": credentialExchange(SsoExchangeBodySchema, UPSTREAM_PATHS.ssoExchange, "sso"),
  refresh,
  logout,
};

/** Route entry; `action` is the `[action]` segment. POST only (every action mutates state). */
export async function handleSessionRequest(request: Request, action: string): Promise<Response> {
  if (!isSessionAction(action)) {
    return errorResponse(404, SESSION_ERROR_CODES.unknownAction, "Unknown session action.");
  }
  if (request.method !== "POST") {
    return errorResponse(405, SESSION_ERROR_CODES.methodNotAllowed, "Method not allowed.");
  }
  if (!isTrustedSameOriginRequest(request)) {
    return errorResponse(403, SESSION_ERROR_CODES.csrfRejected, "Request rejected.");
  }

  return ACTION_HANDLERS[action]({ request, config: getSessionServerConfig() });
}
