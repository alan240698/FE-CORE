import { describe, it, expect } from "vitest";
import { DEFAULT_REQUIRE_SIGN_IN, parseRequireSignIn } from "./signInRequirement";

describe("parseRequireSignIn", () => {
  it("defaults when unset", () => {
    expect(parseRequireSignIn(undefined)).toBe(DEFAULT_REQUIRE_SIGN_IN);
    expect(parseRequireSignIn("")).toBe(DEFAULT_REQUIRE_SIGN_IN);
  });

  it("reads true/false", () => {
    expect(parseRequireSignIn("true")).toBe(true);
    expect(parseRequireSignIn("false")).toBe(false);
  });

  it.each(["yes", "1", "FALSE", "off"])("throws on %s instead of guessing", (value) => {
    expect(() => parseRequireSignIn(value)).toThrow(/NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN/);
  });
});
