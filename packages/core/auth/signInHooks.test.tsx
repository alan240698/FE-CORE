// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import type { ReactNode } from "react";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { act, renderHook, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { authReducer } from "./authSlice";
import type { AuthState } from "./authSlice";
import { sessionApi } from "./authSession";
import {
  usePasswordSignIn,
  useRedirectWhenSignedIn,
  useRedirectWhenSignedOut,
  useSsoCallback,
} from "./signInHooks";
import { navigateAfterSignIn } from "./signInNavigation";
import { makeAuthState, makeErrorEnvelope, makeSessionPayload } from "./testing/fixtures";

vi.mock("./signInNavigation", () => ({
  navigateAfterSignIn: vi.fn(),
  startSsoSignIn: vi.fn(),
}));

let exchangeCalls = 0;

const server = setupServer(
  http.post("*/api/session/login", async ({ request }) => {
    const body = (await request.json()) as { password: string };
    return body.password === "right"
      ? HttpResponse.json(makeSessionPayload())
      : HttpResponse.json(makeErrorEnvelope("invalid", "Invalid"), { status: 422 });
  }),
  http.post("*/api/session/sso-exchange", () => {
    exchangeCalls += 1;
    return HttpResponse.json(makeSessionPayload({ loginMethod: "sso" }));
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  exchangeCalls = 0;
  vi.mocked(navigateAfterSignIn).mockClear();
});
afterAll(() => server.close());

function makeWrapper(auth: AuthState = makeAuthState()) {
  const store = configureStore({
    reducer: { auth: authReducer, [sessionApi.reducerPath]: sessionApi.reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(sessionApi.middleware),
    preloadedState: { auth },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  return { store, wrapper };
}

describe("useRedirectWhenSignedIn", () => {
  it("does not navigate while the session is unknown or anonymous", () => {
    const { wrapper } = makeWrapper(makeAuthState({ sessionStatus: "anonymous" }));
    const { result } = renderHook(() => useRedirectWhenSignedIn("/it-ticket"), { wrapper });

    expect(result.current).toBe("anonymous");
    expect(navigateAfterSignIn).not.toHaveBeenCalled();
  });

  it("navigates to returnTo once authenticated", () => {
    const { wrapper } = makeWrapper(
      makeAuthState({ accessToken: "t", sessionStatus: "authenticated" }),
    );
    renderHook(() => useRedirectWhenSignedIn("/it-ticket"), { wrapper });

    expect(navigateAfterSignIn).toHaveBeenCalledWith("/it-ticket");
  });
});

describe("usePasswordSignIn", () => {
  it("stores the session on success", async () => {
    const { store, wrapper } = makeWrapper();
    const { result } = renderHook(() => usePasswordSignIn(), { wrapper });

    act(() => result.current.signIn({ email: "a@b.com", password: "right" }));

    await waitFor(() => expect(store.getState().auth.sessionStatus).toBe("authenticated"));
    expect(result.current.errorKind).toBeNull();
  });

  it("reports a classified error on failure", async () => {
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => usePasswordSignIn(), { wrapper });

    act(() => result.current.signIn({ email: "a@b.com", password: "wrong" }));

    await waitFor(() => expect(result.current.errorKind).toBe("invalidCredentials"));
    expect(result.current.isSubmitting).toBe(false);
  });
});

describe("useSsoCallback", () => {
  it("reports a missing code without calling the backend", () => {
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useSsoCallback(null, "/"), { wrapper });

    expect(result.current).toEqual({ status: "error", reason: "missingCode" });
    expect(exchangeCalls).toBe(0);
  });

  it("exchanges the code once and navigates to returnTo", async () => {
    const { wrapper } = makeWrapper();
    const { rerender } = renderHook(() => useSsoCallback("one-time", "/it-ticket"), { wrapper });
    rerender();

    await waitFor(() => expect(navigateAfterSignIn).toHaveBeenCalledWith("/it-ticket"));
    expect(exchangeCalls).toBe(1);
  });

  it("removes the one-time code from the address bar before using it", async () => {
    window.history.replaceState(null, "", "/auth/sso/callback?sso_code=secret&returnTo=%2F");
    const { wrapper } = makeWrapper();

    renderHook(() => useSsoCallback("secret", "/"), { wrapper });

    expect(window.location.search).toBe("?returnTo=%2F");
    // Let the exchange finish so it can't leak into the next test.
    await waitFor(() => expect(navigateAfterSignIn).toHaveBeenCalled());
  });

  it("reports a classified error when the exchange fails", async () => {
    server.use(
      http.post("*/api/session/sso-exchange", () =>
        HttpResponse.json(makeErrorEnvelope("expired", "Expired"), { status: 401 }),
      ),
    );
    const { wrapper } = makeWrapper();
    const { result } = renderHook(() => useSsoCallback("used-code", "/"), { wrapper });

    await waitFor(() =>
      expect(result.current).toEqual({ status: "error", reason: "invalidCredentials" }),
    );
    expect(navigateAfterSignIn).not.toHaveBeenCalled();
  });
});

describe("useRedirectWhenSignedOut", () => {
  function stubLocation(pathname: string, search = "") {
    const replace = vi.fn();
    vi.stubGlobal("location", { ...window.location, pathname, search, replace });
    return replace;
  }

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends an anonymous visitor to the login page, coming back to the same URL", () => {
    const replace = stubLocation("/it-ticket/reports", "?page=2");

    const { wrapper } = makeWrapper(makeAuthState({ sessionStatus: "anonymous" }));
    renderHook(() => useRedirectWhenSignedOut(), { wrapper });

    expect(replace).toHaveBeenCalledWith("/login?returnTo=%2Fit-ticket%2Freports%3Fpage%3D2");
  });

  it.each(["unknown", "authenticated"] as const)("stays put while the session is %s", (status) => {
    const replace = stubLocation("/");

    const { wrapper } = makeWrapper(makeAuthState({ sessionStatus: status }));
    renderHook(() => useRedirectWhenSignedOut(), { wrapper });

    expect(replace).not.toHaveBeenCalled();
  });
});
