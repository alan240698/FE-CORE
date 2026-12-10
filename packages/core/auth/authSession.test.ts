// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "./authSlice";
import type { AuthState } from "./authSlice";
import { getSsoStartUrl, sessionApi } from "./authSession";
import { SESSION_CSRF_HEADER, SESSION_CSRF_VALUE } from "./sessionContract";
import { makeAuthState, makeErrorEnvelope, makeSessionPayload } from "./testing/fixtures";

let lastHeaders: Headers | null = null;

const server = setupServer(
  http.post("*/api/session/login", async ({ request }) => {
    lastHeaders = request.headers;
    const body = (await request.json()) as { password: string };
    if (body.password !== "correct-password") {
      return HttpResponse.json(makeErrorEnvelope("invalid_credentials", "Invalid"), {
        status: 422,
      });
    }
    return HttpResponse.json(makeSessionPayload({ loginMethod: "password" }));
  }),
  http.post("*/api/session/sso-exchange", () =>
    HttpResponse.json(makeSessionPayload({ loginMethod: "sso" })),
  ),
  http.post("*/api/session/logout", ({ request }) => {
    lastHeaders = request.headers;
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  lastHeaders = null;
});
afterAll(() => server.close());

function makeTestStore(auth: AuthState = makeAuthState()) {
  return configureStore({
    reducer: {
      auth: authReducer,
      [sessionApi.reducerPath]: sessionApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(sessionApi.middleware),
    preloadedState: { auth },
  });
}

const loggedIn = makeAuthState({
  accessToken: "access-token-1",
  user: { id: "1", email: "a@b.com", displayName: "A", avatarUrl: null, timeZone: null },
  permissions: ["access_admin_console"],
  role: "staff",
  loginMethod: "password",
  sessionStatus: "authenticated",
});

describe("login", () => {
  it("stores the session and sends the CSRF header", async () => {
    const store = makeTestStore();

    const result = await store.dispatch(
      sessionApi.endpoints.login.initiate({ email: "a@b.com", password: "correct-password" }),
    );

    expect(result.data?.accessToken).toBe("access-token-1");
    expect(store.getState().auth.accessToken).toBe("access-token-1");
    expect(store.getState().auth.loginMethod).toBe("password");
    expect(store.getState().auth.sessionStatus).toBe("authenticated");
    expect(lastHeaders?.get(SESSION_CSRF_HEADER)).toBe(SESSION_CSRF_VALUE);
  });

  it("surfaces a failed login as an error and stores nothing", async () => {
    const store = makeTestStore();

    const result = await store.dispatch(
      sessionApi.endpoints.login.initiate({ email: "a@b.com", password: "wrong" }),
    );

    expect(result.error).toMatchObject({ status: 422 });
    expect(store.getState().auth.accessToken).toBeNull();
  });
});

describe("exchangeSso", () => {
  it("stores the session tagged as sso", async () => {
    const store = makeTestStore();

    await store.dispatch(sessionApi.endpoints.exchangeSso.initiate({ code: "one-time-code" }));

    expect(store.getState().auth.accessToken).toBe("access-token-1");
    expect(store.getState().auth.loginMethod).toBe("sso");
  });
});

describe("logout", () => {
  it("sends the bearer token, then clears the session", async () => {
    const store = makeTestStore(loggedIn);

    await store.dispatch(sessionApi.endpoints.logout.initiate());

    expect(lastHeaders?.get("authorization")).toBe("Bearer access-token-1");
    expect(store.getState().auth.accessToken).toBeNull();
    expect(store.getState().auth.sessionStatus).toBe("anonymous");
  });

  it("clears the session even when the route fails (best-effort)", async () => {
    server.use(http.post("*/api/session/logout", () => new HttpResponse(null, { status: 500 })));
    const store = makeTestStore(loggedIn);

    await store.dispatch(sessionApi.endpoints.logout.initiate());

    expect(store.getState().auth.accessToken).toBeNull();
  });
});

describe("getSsoStartUrl", () => {
  it("keeps a path in the API base URL", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://api.example.com/backend");
    const { getSsoStartUrl: withPath } = await import("./authSession");
    expect(withPath()).toBe("https://api.example.com/backend/api/auth/sso/start");
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("points at the backend's SSO start route", () => {
    expect(new URL(getSsoStartUrl()).pathname).toBe("/api/auth/sso/start");
  });

  it("carries the return path only when given", () => {
    expect(new URL(getSsoStartUrl("/dashboard")).searchParams.get("return")).toBe("/dashboard");
    expect(new URL(getSsoStartUrl()).searchParams.has("return")).toBe(false);
  });
});
