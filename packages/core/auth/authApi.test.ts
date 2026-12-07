// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "./authSlice";
import type { AuthState } from "./authSlice";
import { makeAuthState, makeSessionPayload } from "./testing/fixtures";
import { baseApi } from "../store/baseApi";

/**
 * This is the single most important test in this package. It directly verifies the
 * fix for a real concurrency bug: before the mutex was added, N concurrent requests
 * hitting 401 at the same time would each independently refresh. This fires 3
 * concurrent requests against 3 DIFFERENT cache keys (so RTK Query doesn't simply
 * dedupe them into one call) and asserts the refresh happens exactly ONCE.
 *
 * The refresh goes to this app's own same-origin session route (`/api/session/refresh`
 * - the refresh token lives in its HttpOnly cookie, see sessionContract.ts), never to
 * Laravel directly. jsdom env: the session URL is built from `window.location`.
 */

let refreshCallCount = 0;
const VALID_TOKEN = "refreshed-token";

const server = setupServer(
  http.post("*/api/session/refresh", () => {
    refreshCallCount += 1;
    return HttpResponse.json(makeSessionPayload({ accessToken: VALID_TOKEN }));
  }),
  http.get("*/protected/:id", ({ request }) => {
    if (request.headers.get("authorization") === `Bearer ${VALID_TOKEN}`) {
      return HttpResponse.json({ ok: true });
    }
    return new HttpResponse(null, { status: 401 });
  }),
);

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  refreshCallCount = 0;
});
afterAll(() => server.close());

const testApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProtected: builder.query<{ ok: boolean }, number>({
      query: (id) => `/protected/${id}`,
    }),
  }),
  overrideExisting: true,
});

function makeTestStore(auth: AuthState) {
  return configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
    preloadedState: { auth },
  });
}

// An expired access token, so the first real request hits 401 and takes the refresh path.
const expiredSession = makeAuthState({
  accessToken: "expired-token",
  loginMethod: "password",
  sessionStatus: "authenticated",
});

describe("baseQueryWithReauth - concurrent 401 race condition", () => {
  it("refreshes ONCE even when 3 requests hit 401 at the same time", async () => {
    const store = makeTestStore(expiredSession);

    const results = await Promise.all([
      store.dispatch(testApi.endpoints.getProtected.initiate(1)),
      store.dispatch(testApi.endpoints.getProtected.initiate(2)),
      store.dispatch(testApi.endpoints.getProtected.initiate(3)),
    ]);

    expect(refreshCallCount).toBe(1);
    for (const result of results) {
      expect(result.data).toEqual({ ok: true });
    }
    expect(store.getState().auth.accessToken).toBe(VALID_TOKEN);
    expect(store.getState().auth.sessionStatus).toBe("authenticated");
  });

  it("clears credentials (session anonymous) when the refresh itself fails", async () => {
    server.use(http.post("*/api/session/refresh", () => new HttpResponse(null, { status: 401 })));

    const store = makeTestStore(expiredSession);
    const result = await store.dispatch(testApi.endpoints.getProtected.initiate(1));

    expect(result.error).toBeDefined();
    expect(store.getState().auth.accessToken).toBeNull();
    expect(store.getState().auth.sessionStatus).toBe("anonymous");
  });
});
