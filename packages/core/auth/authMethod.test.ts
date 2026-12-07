import { describe, it, expect } from "vitest";
import { AuthMethodSchema, DEFAULT_AUTH_METHODS, parseAuthMethods } from "./authMethod";

describe("AuthMethodSchema", () => {
  it("accepts sso and password", () => {
    expect(AuthMethodSchema.parse("sso")).toBe("sso");
    expect(AuthMethodSchema.parse("password")).toBe("password");
  });
});

describe("parseAuthMethods", () => {
  it("offers both methods when the env var is unset", () => {
    expect(parseAuthMethods(undefined)).toEqual(DEFAULT_AUTH_METHODS);
    expect(DEFAULT_AUTH_METHODS).toEqual(["sso", "password"]);
  });

  it("accepts both, or just one of them", () => {
    expect(parseAuthMethods("sso,password")).toEqual(["sso", "password"]);
    expect(parseAuthMethods("sso")).toEqual(["sso"]);
    expect(parseAuthMethods("password")).toEqual(["password"]);
  });

  it("always returns the fixed display order, ignoring spaces and duplicates", () => {
    expect(parseAuthMethods(" password , sso ")).toEqual(["sso", "password"]);
    expect(parseAuthMethods("password,password")).toEqual(["password"]);
  });

  it("rejects a typo or an unsupported method instead of hiding it - must be loud", () => {
    expect(() => parseAuthMethods("Sso")).toThrow();
    expect(() => parseAuthMethods("sso,otp")).toThrow();
  });

  it("rejects an empty list - the login page would offer no way in", () => {
    expect(() => parseAuthMethods("")).toThrow();
    expect(() => parseAuthMethods(" , ")).toThrow();
  });
});
