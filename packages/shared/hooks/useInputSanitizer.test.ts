import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import DOMPurify from "dompurify";
import { useInputSanitizer } from "./useInputSanitizer";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useInputSanitizer", () => {
  it("strips all HTML tags by default, keeping only text content", () => {
    const { result } = renderHook(() => useInputSanitizer());

    // DOMPurify drops <script> together with its content, unlike other tags.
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

  it("removes event handlers even when the caller allows them", () => {
    const { result } = renderHook(() =>
      useInputSanitizer({ allowedTags: ["b"], allowedAttributes: ["onclick", "ONMOUSEOVER"] }),
    );

    expect(result.current.sanitize('<b onclick="alert(1)" onmouseover="alert(2)">x</b>')).toBe(
      "<b>x</b>",
    );
  });

  it("removes dangerous tags and style even when the caller allows them", () => {
    const { result } = renderHook(() =>
      useInputSanitizer({
        allowedTags: ["b", "script", "iframe", "style", "svg"],
        allowedAttributes: ["style", "srcdoc"],
      }),
    );

    const output = result.current.sanitize(
      '<b style="position:fixed">x</b><script>alert(1)</script><iframe srcdoc="<p>"></iframe><svg></svg><style>*{}</style>',
    );

    expect(output).toBe("<b>x</b>");
  });

  it("strips data-* attributes unless listed", () => {
    const { result } = renderHook(() => useInputSanitizer({ allowedTags: ["b"] }));

    expect(result.current.sanitize('<b data-toggle="modal">x</b>')).toBe("<b>x</b>");
  });

  it("keeps http(s), mailto and relative links but drops other schemes", () => {
    const { result } = renderHook(() =>
      useInputSanitizer({ allowedTags: ["a"], allowedAttributes: ["href"] }),
    );
    const href = (value: string) =>
      result.current.sanitize(`<a href="${value}">x</a>`).includes(`href="${value}"`);

    expect(href("https://example.com/a")).toBe(true);
    expect(href("mailto:someone@example.com")).toBe(true);
    expect(href("/tickets/1")).toBe(true);
    expect(href("ftp://example.com")).toBe(false);
    expect(href("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(href("JaVaScRiPt:alert(1)")).toBe(false);
  });

  it("handles non-string input without throwing", () => {
    const { result } = renderHook(() => useInputSanitizer());

    expect(result.current.sanitize(42)).toBe("42");
    expect(result.current.sanitize(true)).toBe("true");
    expect(result.current.sanitize(null)).toBe("");
    expect(result.current.sanitize(undefined)).toBe("");
    expect(result.current.sanitize({ toString: () => "<img src=x onerror=alert(1)>" })).toBe("");
  });

  it("fails closed when DOMPurify can't run (server render)", () => {
    vi.spyOn(DOMPurify, "isSupported", "get").mockReturnValue(false);
    const { result } = renderHook(() => useInputSanitizer());

    expect(result.current.sanitize("<b>x</b>")).toBe("");
  });

  it("returns the same sanitize function across renders with default options", () => {
    const { result, rerender } = renderHook(() => useInputSanitizer());
    const first = result.current.sanitize;

    rerender();

    expect(result.current.sanitize).toBe(first);
  });
});
