import { z } from "zod";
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
import { getSessionServerConfig } from "./sessionServerConfig";
import type { SessionServerConfig } from "./sessionServerConfig";

/**
 * The server half of the session (RFC 10017 §6.2 "Token-Mediating Backend" - see
 * `../sessionContract.ts` for the whole picture): a same-origin route handler that
 * talks to Laravel SERVER-TO-SERVER for login / SSO-exchange / refresh / logout, keeps
 * the refresh token in an HttpOnly cookie, and hands the browser only the access
 * token. Framework-agnostic (plain `Request` in, `Response` out) - an app mounts it
 * with a 3-line route file (`apps/shell/app/api/session/[action]/route.ts`).
 *
 * Every Laravel path it calls (`AUTH_API_BASE`) is still UNCONFIRMED - see
 * `../authApiBase.ts` and backend tickets IAM/002 + IAM/003.
 */

export const SESSION_ERROR_CODES = {
  unknownAction: "session_unknown_action",
  methodNotAllowed: "session_method_not_allowed",
  csrfRejected: "session_csrf_rejected",
  invalidBody: "session_invalid_body",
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

function jsonResponse(status: number, body: unknown, setCookie?: string): Response {
  const headers = new Headers(NO_STORE_HEADERS);
  if (setCookie) headers.append("set-cookie", setCookie);
  return new Response(JSON.stringify(body), { status, headers });
}

/** Same envelope as Laravel's own `apiError()` macro - the UI handles one error shape,
 * whether the failure came from this handler or was relayed from Laravel. */
function errorResponse(
  status: number,
  code: SessionErrorCode,
  message: string,
  setCookie?: string,
): Response {
  return jsonResponse(
    status,
    { data: null, request_id: crypto.randomUUID(), errors: [{ code, field: null, message }] },
    setCookie,
  );
}

function clearedCookie(config: SessionServerConfig): string {
  return serializeExpiredSessionCookie(config.cookieName, config.secureCookies);
}

// -----------------------------------------------------------------------------
// Request checks
// -----------------------------------------------------------------------------

/**
 * CSRF defense (RFC 10017 §6.1.3.3): the static custom header (a cross-site page can't
 * send it without a CORS preflight these routes never approve) AND an `Origin` that
 * matches the host the request was addressed to. `SameSite=Strict` on the cookie is a
 * 3rd layer, not relied on alone.
 */
function isTrustedSameOriginRequest(request: Request): boolean {
  if (request.headers.get(SESSION_CSRF_HEADER) !== SESSION_CSRF_VALUE) return false;

  const origin = request.headers.get("origin");
  if (!origin) return false;

  // Behind Traefik / the shell's own Multi-Zones proxy, `Host` may be the internal
  // address - the public host is in `X-Forwarded-Host` (first entry if chained).
  const host =
    request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ?? request.headers.get("host");
  if (!host) return false;

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/** The real client's IP, forwarded so the backend's per-IP throttling (`throttle:login`)
 * keeps counting per USER - every server-to-server call otherwise arrives from this
 * one server's IP. The backend must trust this header only from this app's servers
 * (backend ticket IAM/003). */
function clientIp(request: Request): string | null {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip")
  );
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

  const ip = clientIp(request);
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

/** Laravel's error answer (wrong password, expired code, ...) passed through as-is -
 * same status, same `apiError()` body - so the UI shows the backend's real message. */
async function relayUpstreamError(upstream: Response): Promise<Response> {
  const body: unknown = await upstream.json().catch(() => null);
  if (body !== null) return jsonResponse(upstream.status, body);
  return errorResponse(
    upstream.status,
    SESSION_ERROR_CODES.upstreamInvalidResponse,
    "The authentication service returned an unreadable error.",
  );
}

/** A successful Laravel token answer -> the access token to the browser, the refresh
 * token into the HttpOnly cookie. The refresh token is never in the JSON body. */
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
  const cookie = serializeSessionCookie(config.cookieName, tokens.refresh_token, {
    maxAgeSeconds: config.refreshTokenTtlSeconds,
    secure: config.secureCookies,
  });

  return jsonResponse(200, toSessionPayload(tokens, loginMethod), cookie);
}

function upstreamUnavailable(err: unknown, setCookie?: string): Response {
  console.error("Session upstream call failed:", err);
  return errorResponse(
    503,
    SESSION_ERROR_CODES.upstreamUnavailable,
    "The authentication service is unreachable. Please try again.",
    setCookie,
  );
}

// -----------------------------------------------------------------------------
// Actions
// -----------------------------------------------------------------------------

/** login and sso-exchange are the same shape: validate the body, call Laravel, issue. */
function credentialExchange<TBody>(
  schema: z.ZodType<TBody>,
  upstreamPath: string,
  loginMethod: AuthMethod,
): ActionHandler {
  return async (context) => {
    const parsed = schema.safeParse(await readJsonBody(context.request));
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
    return errorResponse(401, SESSION_ERROR_CODES.noSession, "No session.", clearedCookie(config));
  }

  let upstream: Response;
  try {
    upstream = await callUpstream(UPSTREAM_PATHS.refresh, { refresh_token: refreshToken }, context);
  } catch (err) {
    // A network blip is not a logout - keep the cookie, the next try may succeed.
    return upstreamUnavailable(err);
  }

  if (upstream.status >= 400 && upstream.status < 500) {
    // The backend rejected the token itself (expired, revoked, already used) - the
    // session is genuinely over, drop the cookie.
    return errorResponse(
      401,
      SESSION_ERROR_CODES.noSession,
      "Session expired.",
      clearedCookie(config),
    );
  }
  if (!upstream.ok) return upstreamUnavailable(`HTTP ${upstream.status}`);

  // No method passed: a refresh doesn't know it - inferred from the user record.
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
  headers.append("set-cookie", clearedCookie(config));
  return new Response(null, { status: 204, headers });
};

const ACTION_HANDLERS: Record<SessionAction, ActionHandler> = {
  login: credentialExchange(LoginBodySchema, UPSTREAM_PATHS.login, "password"),
  "sso-exchange": credentialExchange(SsoExchangeBodySchema, UPSTREAM_PATHS.ssoExchange, "sso"),
  refresh,
  logout,
};

/**
 * Entry point for an app's route file - `action` is the dynamic `[action]` segment.
 * Only `POST` is ever valid (every action changes server-side state).
 */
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
