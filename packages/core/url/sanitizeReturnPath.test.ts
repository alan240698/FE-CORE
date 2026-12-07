import { describe, it, expect } from "vitest";
import { MAX_RETURN_PATH_LENGTH, sanitizeReturnPath } from "./sanitizeReturnPath";

const FALLBACK = "/";

describe("sanitizeReturnPath", () => {
  it.each([
    ["/it-ticket", "/it-ticket"],
    ["/it-ticket/tickets/42?tab=history#comments", "/it-ticket/tickets/42?tab=history#comments"],
    ["/a/../b", "/b"],
  ])("keeps the same-origin path %s", (input, expected) => {
    expect(sanitizeReturnPath(input, FALLBACK)).toBe(expected);
  });

  it.each([
    ["an absolute URL", "https://evil.example.com/steal"],
    ["a protocol-relative URL", "//evil.example.com"],
    ["a backslash trick", "/\\evil.example.com"],
    ["a javascript: URL", "javascript:alert(1)"],
    ["a relative path without a leading slash", "it-ticket"],
    ["a tab smuggled in", "/\t/evil.example.com"],
    ["a newline smuggled in", "/\n/evil.example.com"],
    ["an empty value", ""],
    ["null", null],
    ["undefined", undefined],
  ])("falls back for %s", (_label, input) => {
    expect(sanitizeReturnPath(input, FALLBACK)).toBe(FALLBACK);
  });

  it("falls back for an over-long value", () => {
    expect(sanitizeReturnPath(`/${"a".repeat(MAX_RETURN_PATH_LENGTH)}`, FALLBACK)).toBe(FALLBACK);
  });

  it("falls back for a disallowed path, whatever its query string", () => {
    expect(sanitizeReturnPath("/login?returnTo=/login", FALLBACK, ["/login"])).toBe(FALLBACK);
  });
});
