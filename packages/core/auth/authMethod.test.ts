import { describe, it, expect } from "vitest";
import { AuthMethodSchema } from "./authMethod";

describe("AuthMethodSchema", () => {
  it("accepts sso and password", () => {
    expect(AuthMethodSchema.parse("sso")).toBe("sso");
    expect(AuthMethodSchema.parse("password")).toBe("password");
  });

  it("defaults to password when the env var is unset", () => {
    expect(AuthMethodSchema.default("password").parse(undefined)).toBe("password");
  });

  it("rejects an unsupported value instead of silently defaulting - a typo must be loud", () => {
    expect(() => AuthMethodSchema.default("password").parse("Sso")).toThrow();
    expect(() => AuthMethodSchema.default("password").parse("otp")).toThrow();
  });
});
