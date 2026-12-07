import { describe, it, expect } from "vitest";
import { readSearchParam } from "./readSearchParam";

describe("readSearchParam", () => {
  it("returns a single value", () => {
    expect(readSearchParam({ returnTo: "/x" }, "returnTo")).toBe("/x");
  });

  it("returns only the first value of a repeated param", () => {
    expect(readSearchParam({ returnTo: ["/x", "//evil"] }, "returnTo")).toBe("/x");
  });

  it("returns null when missing", () => {
    expect(readSearchParam({}, "returnTo")).toBeNull();
    expect(readSearchParam({ returnTo: [] }, "returnTo")).toBeNull();
  });
});
