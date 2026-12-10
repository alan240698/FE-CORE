import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import {
  buildContentSecurityPolicy,
  createNonce,
  parseCspSources,
  readCspExtraSources,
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

  it("adds the configured extra origins to their own directive only", () => {
    const policy = buildContentSecurityPolicy({
      ...BASE,
      extraSources: {
        img: ["https://cdn.example.com"],
        connect: ["wss://ws.example.com"],
        frame: ["https://challenges.cloudflare.com"],
      },
    });

    expect(policy).toContain("img-src 'self' data: blob: https://cdn.example.com");
    expect(policy).toContain("connect-src 'self' https://api.example.com wss://ws.example.com");
    expect(policy).toContain("frame-src 'self' https://challenges.cloudflare.com");
  });

  it("allows frames from this origin only by default", () => {
    expect(buildContentSecurityPolicy(BASE)).toContain("frame-src 'self';");
  });
});

describe("createNonce", () => {
  it("is fresh every time and base64", () => {
    const a = createNonce();
    expect(a).not.toBe(createNonce());
    expect(a).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });
});

describe("parseCspSources", () => {
  it("accepts origins with the directive's protocols", () => {
    expect(parseCspSources("img", " https://a.example.com  https://b.example.com/ ")).toEqual([
      "https://a.example.com",
      "https://b.example.com",
    ]);
    expect(parseCspSources("connect", "wss://ws.example.com https://api2.example.com")).toEqual([
      "wss://ws.example.com",
      "https://api2.example.com",
    ]);
    expect(parseCspSources("frame", undefined)).toEqual([]);
  });

  it.each([
    ["img", "http://a.example.com"],
    ["img", "wss://a.example.com"],
    ["img", "https://a.example.com/path"],
    ["frame", "*"],
    ["connect", "https://a.com;script-src *"],
    ["connect", "ws://insecure.example.com"],
    ["img", "https://a.com;script-src"],
    ["img", "https://a.com,b.com"],
    ["frame", "https://a_b.example.com"],
  ] as const)("refuses %s %s", (directive, value) => {
    expect(() => parseCspSources(directive, value)).toThrow(/CSP_/);
  });

  it("reads every CSP_*_SRC variable", () => {
    expect(
      readCspExtraSources({
        CSP_IMG_SRC: "https://img.example.com",
        CSP_FRAME_SRC: "https://challenges.cloudflare.com",
      }),
    ).toEqual({
      img: ["https://img.example.com"],
      connect: [],
      frame: ["https://challenges.cloudflare.com"],
    });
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
