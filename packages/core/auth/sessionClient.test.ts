// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { SESSION_CSRF_HEADER, SESSION_CSRF_VALUE, SESSION_LOCK_NAME } from "./sessionContract";
import { refreshSession, sessionActionUrl, withSessionLock } from "./sessionClient";
import { makeSessionPayload } from "./testing/fixtures";

let refreshCalls = 0;
let lastCsrfHeader: string | null = null;

const server = setupServer(
  http.post("*/api/session/refresh", ({ request }) => {
    refreshCalls += 1;
    lastCsrfHeader = request.headers.get(SESSION_CSRF_HEADER);
    return HttpResponse.json(makeSessionPayload());
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  refreshCalls = 0;
  lastCsrfHeader = null;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

describe("sessionActionUrl", () => {
  it("is absolute on this origin's root - never under a zone's basePath", () => {
    expect(sessionActionUrl("refresh")).toBe(`${window.location.origin}/api/session/refresh`);
  });
});

describe("refreshSession", () => {
  it("returns the new session and sends the CSRF header", async () => {
    const session = await refreshSession();

    expect(session).toEqual(makeSessionPayload());
    expect(lastCsrfHeader).toBe(SESSION_CSRF_VALUE);
  });

  it("shares ONE request between concurrent callers in the same tab", async () => {
    const results = await Promise.all([refreshSession(), refreshSession(), refreshSession()]);

    expect(refreshCalls).toBe(1);
    expect(new Set(results).size).toBe(1);
  });

  it("starts a new request once the previous one settled", async () => {
    await refreshSession();
    await refreshSession();

    expect(refreshCalls).toBe(2);
  });

  it("returns null when there is no session (401)", async () => {
    server.use(http.post("*/api/session/refresh", () => new HttpResponse(null, { status: 401 })));
    expect(await refreshSession()).toBeNull();
  });

  it("returns null (never throws) when the route is unreachable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.post("*/api/session/refresh", () => HttpResponse.error()));
    expect(await refreshSession()).toBeNull();
  });

  it("returns null when the payload doesn't match the contract", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.post("*/api/session/refresh", () => HttpResponse.json({ accessToken: 1 })));
    expect(await refreshSession()).toBeNull();
  });

  it("refreshes inside the cross-tab Web Lock when the browser has one", async () => {
    const request = vi.fn((_name: string, task: () => Promise<unknown>) => task());
    vi.stubGlobal("navigator", { ...navigator, locks: { request } });

    await refreshSession();

    expect(request).toHaveBeenCalledWith(SESSION_LOCK_NAME, expect.any(Function));
    expect(refreshCalls).toBe(1);
  });
});

describe("withSessionLock", () => {
  it("runs the task directly when the Web Locks API is unavailable", async () => {
    vi.stubGlobal("navigator", { ...navigator, locks: undefined });
    await expect(withSessionLock(async () => "ran")).resolves.toBe("ran");
  });
});
