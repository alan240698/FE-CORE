import { describe, it, expect } from "vitest";
import {
  getSessionCookieName,
  isSessionCookieName,
  readCookie,
  serializeExpiredSessionCookie,
  serializeSessionCookie,
  withoutSessionCookies,
} from "./cookies";

describe("getSessionCookieName", () => {
  it("uses the __Host- prefix when Secure", () => {
    expect(getSessionCookieName(true)).toBe("__Host-archetype-rt");
  });

  it("drops the prefix for plain-HTTP local dev (the prefix requires Secure)", () => {
    expect(getSessionCookieName(false)).toBe("archetype-rt");
  });
});

describe("serializeSessionCookie", () => {
  it("sets every hardening attribute", () => {
    const cookie = serializeSessionCookie("__Host-archetype-rt", "tok", {
      maxAgeSeconds: 7200,
      secure: true,
    });
    const attributes = cookie.split("; ");

    expect(attributes[0]).toBe("__Host-archetype-rt=tok");
    expect(attributes).toEqual(
      expect.arrayContaining(["Path=/", "HttpOnly", "SameSite=Strict", "Max-Age=7200", "Secure"]),
    );
    // __Host- forbids a Domain attribute - it must never be set.
    expect(cookie).not.toMatch(/Domain=/i);
  });

  it("omits Secure only when told to", () => {
    expect(
      serializeSessionCookie("archetype-rt", "tok", { maxAgeSeconds: 1, secure: false }),
    ).not.toContain("Secure");
  });

  it("encodes the value", () => {
    expect(serializeSessionCookie("n", "a;b", { maxAgeSeconds: 1, secure: true })).toContain(
      "n=a%3Bb",
    );
  });
});

describe("serializeExpiredSessionCookie", () => {
  it("expires the cookie immediately with the same flags", () => {
    const cookie = serializeExpiredSessionCookie("__Host-archetype-rt", true);
    expect(cookie).toContain("__Host-archetype-rt=;");
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toContain("HttpOnly");
  });
});

describe("readCookie", () => {
  it("reads one cookie out of a Cookie header", () => {
    expect(readCookie("a=1; archetype-rt=tok%3B1; b=2", "archetype-rt")).toBe("tok;1");
  });

  it("returns null when the header or the cookie is missing", () => {
    expect(readCookie(null, "archetype-rt")).toBeNull();
    expect(readCookie("a=1", "archetype-rt")).toBeNull();
  });

  it("does not match a cookie whose name merely contains the wanted name", () => {
    expect(readCookie("x-archetype-rt=nope", "archetype-rt")).toBeNull();
  });
});

describe("withoutSessionCookies / isSessionCookieName", () => {
  it("strips both name variants and keeps every other cookie", () => {
    expect(withoutSessionCookies("a=1; archetype-rt=x; __Host-archetype-rt=y; b=2")).toBe(
      "a=1; b=2",
    );
  });

  it("recognizes only the session cookie's names", () => {
    expect(isSessionCookieName("__Host-archetype-rt")).toBe(true);
    expect(isSessionCookieName("archetype-rt")).toBe(true);
    expect(isSessionCookieName("laravel_session")).toBe(false);
  });
});
