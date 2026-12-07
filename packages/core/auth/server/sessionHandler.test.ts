import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { SESSION_CSRF_HEADER, SESSION_CSRF_VALUE } from "../sessionContract";
import { makeErrorEnvelope, makeTokenEnvelope, makeUserPayload } from "../testing/fixtures";
import { handleSessionRequest, SESSION_ERROR_CODES } from "./sessionHandler";
import { DEFAULT_REFRESH_TOKEN_TTL_SECONDS } from "./sessionServerConfig";

/**
 * The server half of the session - the security-critical part: CSRF rejection, the
 * refresh token never reaching the JSON body, cookie flags, and what happens to the
 * cookie on every kind of upstream failure. Laravel is mocked with msw at the real
 * (still UNCONFIRMED) `/api/auth/*` paths; `NEXT_PUBLIC_API_BASE_URL` is
 * `http://localhost:3000` in this package's vitest config.
 */

const APP_ORIGIN = "https://intranet.example.com";
const UPSTREAM = "http://localhost:3000/api/auth";
const DEV_COOKIE = "archetype-rt"; // NODE_ENV is "test" here -> not Secure, no prefix

interface UpstreamCall {
  path: string;
  body: unknown;
  headers: Headers;
}

let upstreamCalls: UpstreamCall[] = [];

function recordAndReply(path: string, reply: () => Response) {
  return http.post(`${UPSTREAM}/${path}`, async ({ request }) => {
    upstreamCalls.push({ path, body: await request.json(), headers: request.headers });
    return reply();
  });
}

const server = setupServer(
  recordAndReply("login", () => HttpResponse.json(makeTokenEnvelope())),
  recordAndReply("sso/exchange", () =>
    HttpResponse.json(makeTokenEnvelope({ user: makeUserPayload({ sso_provider: "azure" }) })),
  ),
  recordAndReply("refresh", () =>
    HttpResponse.json(
      makeTokenEnvelope({ token: "access-token-2", refresh_token: "refresh-token-2" }),
    ),
  ),
  recordAndReply("logout", () =>
    HttpResponse.json({ data: { message: "ok" }, request_id: "r", errors: null }),
  ),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  upstreamCalls = [];
  vi.unstubAllEnvs();
});
afterAll(() => server.close());

interface SessionRequestOptions {
  body?: unknown;
  cookie?: string;
  origin?: string | null;
  csrf?: boolean;
  method?: string;
  headers?: Record<string, string>;
}

function sessionRequest(
  action: string,
  {
    body,
    cookie,
    origin = APP_ORIGIN,
    csrf = true,
    method = "POST",
    headers = {},
  }: SessionRequestOptions = {},
): Promise<Response> {
  const requestHeaders = new Headers({
    "content-type": "application/json",
    "x-forwarded-host": new URL(APP_ORIGIN).host,
    ...headers,
  });
  if (origin) requestHeaders.set("origin", origin);
  if (csrf) requestHeaders.set(SESSION_CSRF_HEADER, SESSION_CSRF_VALUE);
  if (cookie) requestHeaders.set("cookie", cookie);

  const request = new Request(`${APP_ORIGIN}/api/session/${action}`, {
    method,
    headers: requestHeaders,
    body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
  });
  return handleSessionRequest(request, action);
}

async function errorCode(response: Response): Promise<string | undefined> {
  const body = (await response.json()) as { errors?: { code: string }[] };
  return body.errors?.[0]?.code;
}

describe("request checks", () => {
  it("404s an unknown action", async () => {
    const response = await sessionRequest("drop-tables");
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe(SESSION_ERROR_CODES.unknownAction);
  });

  it("405s anything but POST", async () => {
    const response = await sessionRequest("refresh", { method: "GET" });
    expect(response.status).toBe(405);
  });

  it("403s a request without the CSRF header, without calling Laravel", async () => {
    const response = await sessionRequest("refresh", { csrf: false, cookie: `${DEV_COOKIE}=tok` });
    expect(response.status).toBe(403);
    expect(await errorCode(response)).toBe(SESSION_ERROR_CODES.csrfRejected);
    expect(upstreamCalls).toHaveLength(0);
  });

  it("403s a request from another origin", async () => {
    const response = await sessionRequest("refresh", {
      origin: "https://evil.example.com",
      cookie: `${DEV_COOKIE}=tok`,
    });
    expect(response.status).toBe(403);
    expect(upstreamCalls).toHaveLength(0);
  });

  it("403s a request with no Origin at all", async () => {
    const response = await sessionRequest("refresh", { origin: null });
    expect(response.status).toBe(403);
  });

  it("answers every response with Cache-Control: no-store", async () => {
    const response = await sessionRequest("refresh");
    expect(response.headers.get("cache-control")).toBe("no-store");
  });
});

describe("login", () => {
  it("returns the access token and puts the refresh token ONLY in an HttpOnly cookie", async () => {
    const response = await sessionRequest("login", {
      body: { email: "a@archetype-group.com", password: "secret" },
    });
    const text = await response.text();
    const cookie = response.headers.get("set-cookie") ?? "";

    expect(response.status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({
      accessToken: "access-token-1",
      loginMethod: "password",
      permissions: ["access_admin_console"],
    });
    expect(text).not.toContain("refresh-token-1");
    expect(cookie).toContain(`${DEV_COOKIE}=refresh-token-1`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Strict");
    expect(cookie).toContain(`Max-Age=${DEFAULT_REFRESH_TOKEN_TTL_SECONDS}`);
  });

  it("sends the credentials to Laravel and forwards the client IP for per-user throttling", async () => {
    await sessionRequest("login", {
      body: { email: "a@archetype-group.com", password: "secret" },
      headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
    });

    expect(upstreamCalls[0]?.body).toEqual({ email: "a@archetype-group.com", password: "secret" });
    expect(upstreamCalls[0]?.headers.get("x-forwarded-for")).toBe("203.0.113.7");
  });

  it("400s an invalid body without calling Laravel", async () => {
    const response = await sessionRequest("login", { body: { email: "" } });
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe(SESSION_ERROR_CODES.invalidBody);
    expect(upstreamCalls).toHaveLength(0);
  });

  it("relays Laravel's own error (status + message) and sets no cookie", async () => {
    server.use(
      http.post(`${UPSTREAM}/login`, () =>
        HttpResponse.json(makeErrorEnvelope("invalid_credentials", "Sai mật khẩu"), {
          status: 422,
        }),
      ),
    );

    const response = await sessionRequest("login", { body: { email: "a@b.com", password: "x" } });

    expect(response.status).toBe(422);
    expect(await errorCode(response)).toBe("invalid_credentials");
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("503s when Laravel is unreachable", async () => {
    server.use(http.post(`${UPSTREAM}/login`, () => HttpResponse.error()));

    const response = await sessionRequest("login", { body: { email: "a@b.com", password: "x" } });

    expect(response.status).toBe(503);
    expect(await errorCode(response)).toBe(SESSION_ERROR_CODES.upstreamUnavailable);
  });

  it("502s (and sets no cookie) when Laravel answers 200 with an unexpected shape", async () => {
    server.use(
      http.post(`${UPSTREAM}/login`, () => HttpResponse.json({ token: "flat-not-enveloped" })),
    );

    const response = await sessionRequest("login", { body: { email: "a@b.com", password: "x" } });

    expect(response.status).toBe(502);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});

describe("sso-exchange", () => {
  it("exchanges the code and tags the session as sso", async () => {
    const response = await sessionRequest("sso-exchange", { body: { code: "one-time" } });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ loginMethod: "sso" });
    expect(upstreamCalls[0]?.body).toEqual({ code: "one-time" });
  });
});

describe("refresh", () => {
  it("401s and clears the cookie when there is no session cookie", async () => {
    const response = await sessionRequest("refresh");

    expect(response.status).toBe(401);
    expect(await errorCode(response)).toBe(SESSION_ERROR_CODES.noSession);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(upstreamCalls).toHaveLength(0);
  });

  it("sends the cookie's refresh token to Laravel and rotates the cookie", async () => {
    const response = await sessionRequest("refresh", { cookie: `${DEV_COOKIE}=refresh-token-1` });

    expect(upstreamCalls[0]?.body).toEqual({ refresh_token: "refresh-token-1" });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ accessToken: "access-token-2" });
    expect(response.headers.get("set-cookie")).toContain(`${DEV_COOKIE}=refresh-token-2`);
  });

  it("infers the login method from the user record", async () => {
    server.use(
      http.post(`${UPSTREAM}/refresh`, () =>
        HttpResponse.json(makeTokenEnvelope({ user: makeUserPayload({ sso_provider: "azure" }) })),
      ),
    );

    const response = await sessionRequest("refresh", { cookie: `${DEV_COOKIE}=tok` });

    expect(await response.json()).toMatchObject({ loginMethod: "sso" });
  });

  it("ends the session (401 + cleared cookie) when Laravel rejects the token", async () => {
    server.use(http.post(`${UPSTREAM}/refresh`, () => new HttpResponse(null, { status: 401 })));

    const response = await sessionRequest("refresh", { cookie: `${DEV_COOKIE}=revoked` });

    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("keeps the cookie on a Laravel 5xx - a backend outage is not a logout", async () => {
    server.use(http.post(`${UPSTREAM}/refresh`, () => new HttpResponse(null, { status: 500 })));

    const response = await sessionRequest("refresh", { cookie: `${DEV_COOKIE}=tok` });

    expect(response.status).toBe(503);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("keeps the cookie when Laravel is unreachable", async () => {
    server.use(http.post(`${UPSTREAM}/refresh`, () => HttpResponse.error()));

    const response = await sessionRequest("refresh", { cookie: `${DEV_COOKIE}=tok` });

    expect(response.status).toBe(503);
    expect(response.headers.get("set-cookie")).toBeNull();
  });
});

describe("logout", () => {
  it("revokes upstream (with the bearer token) and clears the cookie", async () => {
    const response = await sessionRequest("logout", {
      cookie: `${DEV_COOKIE}=refresh-token-1`,
      headers: { authorization: "Bearer access-token-1" },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
    expect(upstreamCalls[0]?.body).toEqual({ refresh_token: "refresh-token-1" });
    expect(upstreamCalls[0]?.headers.get("authorization")).toBe("Bearer access-token-1");
  });

  it("still clears the cookie when Laravel is unreachable", async () => {
    server.use(http.post(`${UPSTREAM}/logout`, () => HttpResponse.error()));

    const response = await sessionRequest("logout", { cookie: `${DEV_COOKIE}=tok` });

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("does not call Laravel when there is no session to revoke", async () => {
    const response = await sessionRequest("logout");
    expect(response.status).toBe(204);
    expect(upstreamCalls).toHaveLength(0);
  });
});

describe("configuration", () => {
  it("uses AUTH_REFRESH_TOKEN_TTL_SECONDS for the cookie lifetime", async () => {
    vi.stubEnv("AUTH_REFRESH_TOKEN_TTL_SECONDS", "60");

    const response = await sessionRequest("login", { body: { email: "a@b.com", password: "x" } });

    expect(response.headers.get("set-cookie")).toContain("Max-Age=60");
  });

  it("fails loudly on an invalid TTL instead of silently falling back", async () => {
    vi.stubEnv("AUTH_REFRESH_TOKEN_TTL_SECONDS", "two hours");

    await expect(
      sessionRequest("login", { body: { email: "a@b.com", password: "x" } }),
    ).rejects.toThrow();
  });

  it("uses a Secure __Host- cookie in production", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const response = await sessionRequest("login", { body: { email: "a@b.com", password: "x" } });
    const cookie = response.headers.get("set-cookie") ?? "";

    expect(cookie).toMatch(/^__Host-archetype-rt=/);
    expect(cookie).toContain("Secure");
  });
});
