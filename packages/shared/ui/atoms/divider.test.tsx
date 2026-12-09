import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Divider } from "./divider";

describe("Divider", () => {
  it("drops the <hr>'s preflight top border when vertical", () => {
    render(<Divider orientation="vertical" />);
    const separator = screen.getByRole("separator");
    expect(separator.getAttribute("aria-orientation")).toBe("vertical");
    expect(separator.className).toContain("border-t-0");
    expect(separator.className).toContain("border-l");
  });

  it("names a labelled divider with its label", () => {
    render(<Divider label="OR" />);
    expect(screen.getByRole("separator", { name: "OR" })).toBeTruthy();
  });
});
