// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "./authSlice";
import type { AuthState } from "./authSlice";
import { SessionBootstrap } from "./SessionBootstrap";
import { broadcastSessionEvent } from "./sessionBroadcast";
import { makeAuthState, makeSessionPayload } from "./testing/fixtures";

const server = setupServer(
  http.post("*/api/session/refresh", () =>
    HttpResponse.json(makeSessionPayload({ loginMethod: "sso" })),
  ),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.restoreAllMocks();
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

  it("does nothing when a session is already in memory", () => {
    // The restore request would start synchronously inside the mount effect.
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    renderBootstrap(makeAuthState({ accessToken: "already", sessionStatus: "authenticated" }));

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("signs this tab out when another tab signs out", async () => {
    const store = renderBootstrap(
      makeAuthState({ accessToken: "already", sessionStatus: "authenticated" }),
    );

    broadcastSessionEvent("signedOut");

    await waitFor(() => expect(store.getState().auth.sessionStatus).toBe("anonymous"));
    expect(store.getState().auth.accessToken).toBeNull();
  });
});
