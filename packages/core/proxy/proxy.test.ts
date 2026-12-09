import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import {
  buildContentSecurityPolicy,
  createNonce,
  parseImageSources,
} from "./contentSecurityPolicy";
import { createAppProxy } from "./createAppProxy";
import { hasSessionCookie, isPublicPath } from "./sessionGuard";

const BASE = {
  nonce: "abc123",
  apiOrigin: "https://api.example.com",
  isDevelopment: false,
  upgradeInsecureRequests: false,
};

describe("buildContentSecurityPolicy", () => {
  it("allows scripts only with the nonce (no unsafe-inline / unsafe-eval)", () => {
    const policy = buildContentSecurityPolicy(BASE);
    const scripts = policy.split("; ").find((d) => d.startsWith("script-src")) ?? "";

    expect(scripts).toBe("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(policy).toContain("connect-src 'self' https://api.example.com");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toContain("upgrade-insecure-requests");
  });

  it("adds unsafe-eval only in development, and upgrade-insecure-requests only on HTTPS", () => {
    expect(buildContentSecurityPolicy({ ...BASE, isDevelopment: true })).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy({ ...BASE, upgradeInsecureRequests: true })).toContain(
      "upgrade-insecure-requests",
    );
  });

  it("adds the configured image origins", () => {
    expect(
      buildContentSecurityPolicy({ ...BASE, imageSources: ["https://cdn.example.com"] }),
    ).toContain("img-src 'self' data: blob: https://cdn.example.com");
  });
});

describe("createNonce", () => {
  it("is fresh every time and base64", () => {
    const a = createNonce();
    expect(a).not.toBe(createNonce());
    expect(a).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });
});

describe("parseImageSources", () => {
  it("accepts https origins", () => {
    expect(parseImageSources(" https://a.example.com  https://b.example.com/ ")).toEqual([
      "https://a.example.com",
      "https://b.example.com",
    ]);
    expect(parseImageSources(undefined)).toEqual([]);
  });

  it.each([
    "http://a.example.com",
    "https://a.example.com/path",
    "*",
    "https://a.com;script-src *",
  ])("refuses %s", (value) => {
    expect(() => parseImageSources(value)).toThrow(/CSP_IMG_SRC/);
  });
});

describe("session guard helpers", () => {
  it("matches public paths exactly or as a prefix segment", () => {
    expect(isPublicPath("/login", ["/login"])).toBe(true);
    expect(isPublicPath("/api/session/refresh", ["/api"])).toBe(true);
    expect(isPublicPath("/login-admin", ["/login"])).toBe(false);
    expect(isPublicPath("/", ["/login"])).toBe(false);
  });

  it("detects the refresh cookie (dev name outside production)", () => {
    expect(hasSessionCookie("a=1; archetype-rt=tok")).toBe(true);
    expect(hasSessionCookie("archetype-at=x")).toBe(false);
    expect(hasSessionCookie(null)).toBe(false);
  });
});

describe("createAppProxy", () => {
  const proxy = createAppProxy({ publicPaths: ["/login", "/api"] });

  it("sends an anonymous visitor of a protected page to the login page, keeping the URL", () => {
    const response = proxy(new NextRequest("http://localhost/reports?page=2"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost/login?returnTo=%2Freports%3Fpage%3D2",
    );
  });

  it("lets public paths through without a session", () => {
    expect(proxy(new NextRequest("http://localhost/login")).status).toBe(200);
    expect(proxy(new NextRequest("http://localhost/api/health")).status).toBe(200);
  });

  it("lets a request with the session cookie through, with a fresh-nonce CSP", () => {
    const request = () =>
      new NextRequest("http://localhost/", { headers: { cookie: "archetype-rt=tok" } });
    const first = proxy(request());
    const second = proxy(request());
    const policy = first.headers.get("content-security-policy") ?? "";

    expect(first.status).toBe(200);
    expect(policy).toMatch(/script-src 'self' 'nonce-[^']+' 'strict-dynamic'/);
    expect(second.headers.get("content-security-policy")).not.toBe(policy);
    // Passed on to Next.js on the request too, so it stamps the nonce on its scripts.
    expect(first.headers.get("x-middleware-request-content-security-policy")).toBe(policy);
  });

  it("asks for upgrade-insecure-requests only behind HTTPS", () => {
    const response = proxy(
      new NextRequest("http://localhost/login", { headers: { "x-forwarded-proto": "https" } }),
    );
    expect(response.headers.get("content-security-policy")).toContain("upgrade-insecure-requests");
  });
});
