import { describe, it, expect } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Avatar } from "./avatar";

describe("Avatar", () => {
  it("names the image with alt", () => {
    render(<Avatar src="/a.png" alt="Jane Doe" />);
    expect(screen.getByRole("img", { name: "Jane Doe" }).tagName).toBe("IMG");
  });

  it("is decorative without alt, for the image and the initials alike", () => {
    const { container, rerender } = render(<Avatar src="/a.png" fallback="JD" />);
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("");

    rerender(<Avatar fallback="JD" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByText("JD").getAttribute("aria-hidden")).toBe("true");
  });

  it("names the initials with alt", () => {
    render(<Avatar fallback="JD" alt="Jane Doe" />);
    expect(screen.getByRole("img", { name: "Jane Doe" }).textContent).toBe("JD");
  });

  it("falls back to the named initials when the image fails", () => {
    const { container } = render(<Avatar src="/broken.png" fallback="JD" alt="Jane Doe" />);
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "Jane Doe" }).textContent).toBe("JD");
  });

  it("keeps the name on the placeholder icon when there are no initials", () => {
    render(<Avatar alt="Jane Doe" />);
    expect(screen.getByRole("img", { name: "Jane Doe" }).tagName.toLowerCase()).toBe("svg");
  });

  it("labels the status dot only when a label is given", () => {
    const { rerender } = render(<Avatar fallback="JD" status="online" />);
    expect(screen.queryByRole("img")).toBeNull();

    rerender(<Avatar fallback="JD" status="online" statusLabel={(s) => `Status: ${s}`} />);
    expect(screen.getByRole("img", { name: "Status: online" })).toBeTruthy();
  });
});
