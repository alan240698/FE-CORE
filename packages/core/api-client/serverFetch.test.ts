import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { z } from "zod";
import { sealToken } from "../auth/server/sealedToken";
import { resolveApiUrl, serverFetch } from "./serverFetch";

const SECRET = "s".repeat(32);
const ACCESS_COOKIE = "archetype-at"; // NODE_ENV "test": no __Host- prefix

let requestCookies = new Map<string, string>();
const readCookieNames: string[] = [];

vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => {
        readCookieNames.push(name);
        const value = requestCookies.get(name);
        return value === undefined ? undefined : { name, value };
      },
    }),
}));

const API = "http://localhost:3000";
const ItemsSchema = z.array(z.object({ id: z.number() }));
let lastHeaders: Headers | null = null;

const server = setupServer(
  http.get(`${API}/items`, ({ request }) => {
    lastHeaders = request.headers;
    return HttpResponse.json([{ id: 1 }]);
  }),
);

async function signIn(token = "access-1") {
  const exp = Math.floor(Date.now() / 1000) + 300;
  requestCookies.set(ACCESS_COOKIE, await sealToken(token, exp, SECRET));
}

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  lastHeaders = null;
  requestCookies = new Map();
  readCookieNames.length = 0;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
afterAll(() => server.close());

const options = { schema: ItemsSchema, fallback: [] };

describe("resolveApiUrl", () => {
  it("resolves a plain absolute path on the API origin", () => {
    expect(resolveApiUrl("/items?page=2")?.toString()).toBe(`${API}/items?page=2`);
  });

  it.each(["items", "//evil.com/x", "/\\evil.com", "@evil.com/x", "https://evil.com/x"])(
    "rejects %s",
    (path) => {
      expect(resolveApiUrl(path)).toBeNull();
    },
  );
});

describe("serverFetch as the signed-in user", () => {
  it("sends the sealed cookie's token as a Bearer header - and no cookies", async () => {
    vi.stubEnv("AUTH_COOKIE_SECRET", SECRET);
    await signIn("access-1");

    await expect(serverFetch("/items", options)).resolves.toEqual([{ id: 1 }]);
    expect(lastHeaders?.get("authorization")).toBe("Bearer access-1");
    expect(lastHeaders?.get("cookie")).toBeNull();
  });

  it("returns the fallback WITHOUT calling the API when there is no session", async () => {
    vi.stubEnv("AUTH_COOKIE_SECRET", SECRET);

    await expect(serverFetch("/items", options)).resolves.toEqual([]);
    expect(lastHeaders).toBeNull();
  });

  it("treats a cookie sealed with another secret as no session", async () => {
    vi.stubEnv("AUTH_COOKIE_SECRET", "x".repeat(32));
    await signIn();

    await expect(serverFetch("/items", options)).resolves.toEqual([]);
    expect(lastHeaders).toBeNull();
  });

  it("returns the fallback when no secret is configured", async () => {
    await signIn();

    await expect(serverFetch("/items", options)).resolves.toEqual([]);
    expect(lastHeaders).toBeNull();
  });
});

describe("serverFetch anonymously", () => {
  it("sends no credentials and reads no cookies", async () => {
    vi.stubEnv("AUTH_COOKIE_SECRET", SECRET);
    await signIn();

    await expect(serverFetch("/items", { ...options, auth: "anonymous" })).resolves.toEqual([
      { id: 1 },
    ]);
    expect(lastHeaders?.get("authorization")).toBeNull();
    expect(readCookieNames).toEqual([]);
  });
});

describe("serverFetch failures", () => {
  it("falls back on a path that leaves the API origin, without fetching", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      serverFetch("@evil.com/items", { ...options, auth: "anonymous" }),
    ).resolves.toEqual([]);
    expect(lastHeaders).toBeNull();
  });

  it("falls back on a non-2xx answer", async () => {
    server.use(http.get(`${API}/items`, () => new HttpResponse(null, { status: 401 })));
    await expect(serverFetch("/items", { ...options, auth: "anonymous" })).resolves.toEqual([]);
  });

  it("refuses to follow a redirect (the token must not travel elsewhere)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("AUTH_COOKIE_SECRET", SECRET);
    await signIn();
    server.use(
      http.get(`${API}/items`, () =>
        HttpResponse.redirect("https://elsewhere.example.com/collect", 302),
      ),
    );

    await expect(serverFetch("/items", options)).resolves.toEqual([]);
  });

  it("falls back (and logs) on an unexpected shape", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.get(`${API}/items`, () => HttpResponse.json({ id: "x" })));

    await expect(serverFetch("/items", { ...options, auth: "anonymous" })).resolves.toEqual([]);
    expect(log).toHaveBeenCalled();
  });
});
