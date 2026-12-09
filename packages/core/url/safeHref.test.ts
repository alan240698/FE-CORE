import { describe, it, expect } from "vitest";
import { isRootRelativePath, isSafeHref } from "./safeHref";

describe("isSafeHref", () => {
  it.each(["/", "/it-ticket", "/it-ticket?x=1#y", "https://example.com/a", "http://example.com"])(
    "accepts %s",
    (value) => {
      expect(isSafeHref(value)).toBe(true);
    },
  );

  it.each([
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    " javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "file:///etc/passwd",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "evil.com/path",
    "",
  ])("refuses %s", (value) => {
    expect(isSafeHref(value)).toBe(false);
  });
});

describe("isRootRelativePath", () => {
  it("accepts only single-slash paths without control characters", () => {
    expect(isRootRelativePath("/a/b")).toBe(true);
    expect(isRootRelativePath("//a")).toBe(false);
    expect(isRootRelativePath("/a\nb")).toBe(false);
    expect(isRootRelativePath("https://a.com")).toBe(false);
  });
});
