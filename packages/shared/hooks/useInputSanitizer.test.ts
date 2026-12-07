import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useInputSanitizer } from "./useInputSanitizer";

describe("useInputSanitizer", () => {
  it("strips all HTML tags by default, keeping only text content", () => {
    const { result } = renderHook(() => useInputSanitizer());

    // DOMPurify drops a <script> element's content along with the tag itself (not just
    // the tag), unlike a plain "every other tag" case - it's treated as forbidden, not
    // merely disallowed.
    expect(result.current.sanitize("<b>bold</b> <script>alert(1)</script>text")).toBe("bold text");
  });

  it("neutralizes a javascript: URL even when the tag itself is allowed", () => {
    const { result } = renderHook(() =>
      useInputSanitizer({ allowedTags: ["a"], allowedAttributes: ["href"] }),
    );

    const output = result.current.sanitize('<a href="javascript:alert(1)">click</a>');

    expect(output).not.toContain("javascript:");
  });

  it("keeps only the explicitly allowed tags/attributes", () => {
    const { result } = renderHook(() =>
      useInputSanitizer({ allowedTags: ["b"], allowedAttributes: [] }),
    );

    const output = result.current.sanitize('<b onclick="evil()">bold</b><i>italic</i>');

    expect(output).toBe("<b>bold</b>italic");
  });

  it("leaves plain text completely untouched", () => {
    const { result } = renderHook(() => useInputSanitizer());

    expect(result.current.sanitize("Just a normal comment.")).toBe("Just a normal comment.");
  });
});
