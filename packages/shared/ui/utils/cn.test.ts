import { describe, it, expect } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it.each([
    [["p-sm", "p-4"], "p-4"],
    [["gap-md", "gap-2"], "gap-2"],
    [["px-3", "px-lg"], "px-lg"],
    [["rounded-control", "rounded-md"], "rounded-md"],
    [["rounded-frame", "rounded-none"], "rounded-none"],
    [["shadow-raised", "shadow-none"], "shadow-none"],
    [["shadow-float", "shadow-md"], "shadow-md"],
  ])("lets the later of conflicting theme-token classes win (%j)", (inputs, expected) => {
    expect(cn(...inputs)).toBe(expected);
  });

  it("keeps classes that don't conflict", () => {
    expect(cn("text-sm", "text-on-accent", "font-display", "font-medium")).toBe(
      "text-sm text-on-accent font-display font-medium",
    );
  });
});
