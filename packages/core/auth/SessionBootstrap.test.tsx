// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "./authSlice";
import type { AuthState } from "./authSlice";
import { SessionBootstrap } from "./SessionBootstrap";
import { makeAuthState, makeSessionPayload } from "./testing/fixtures";

let refreshCalls = 0;

const server = setupServer(
  http.post("*/api/session/refresh", () => {
    refreshCalls += 1;
    return HttpResponse.json(makeSessionPayload({ loginMethod: "sso" }));
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  refreshCalls = 0;
});
afterAll(() => server.close());

function renderBootstrap(auth: AuthState = makeAuthState()) {
  const store = configureStore({ reducer: { auth: authReducer }, preloadedState: { auth } });
  render(
    <Provider store={store}>
      <SessionBootstrap />
    </Provider>,
  );
  return store;
}

describe("SessionBootstrap", () => {
  it("restores the session from the refresh cookie when a zone loads", async () => {
    const store = renderBootstrap();

    await waitFor(() => expect(store.getState().auth.sessionStatus).toBe("authenticated"));
    expect(store.getState().auth.accessToken).toBe("access-token-1");
    expect(store.getState().auth.loginMethod).toBe("sso");
  });

  it("resolves to anonymous when there is no session", async () => {
    server.use(http.post("*/api/session/refresh", () => new HttpResponse(null, { status: 401 })));

    const store = renderBootstrap();

    await waitFor(() => expect(store.getState().auth.sessionStatus).toBe("anonymous"));
  });

  it("does nothing when a session is already in memory", async () => {
    renderBootstrap(makeAuthState({ accessToken: "already", sessionStatus: "authenticated" }));

    // Give a would-be request time to happen.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(refreshCalls).toBe(0);
  });
});
