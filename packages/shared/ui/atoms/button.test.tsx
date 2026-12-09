import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "./button";

describe("Button", () => {
  it("defaults to type=button so it never submits a form by accident", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).getAttribute("type")).toBe("button");
  });

  it("lets the caller make it a submit button", () => {
    render(<Button type="submit">Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).getAttribute("type")).toBe("submit");
  });

  it("is busy and disabled while loading, and keeps its accessible name", () => {
    render(<Button loading>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" }) as HTMLButtonElement;
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.disabled).toBe(true);
  });

  it("renders no aria-busy/aria-disabled when idle", () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button.hasAttribute("aria-busy")).toBe(false);
    expect(button.hasAttribute("aria-disabled")).toBe(false);
  });

  it("takes an icon-only button's name from aria-label", () => {
    render(<Button iconOnly icon={<svg />} aria-label="Close" />);
    expect(screen.getByRole("button", { name: "Close" })).toBeTruthy();
  });

  it("requires an accessible name for an icon-only button at the type level", () => {
    // @ts-expect-error - iconOnly without aria-label/aria-labelledby
    render(<Button iconOnly icon={<svg />} />);
  });

  it("takes a disabled non-button element out of the tab order", () => {
    render(
      <Button as="a" href="/x" disabled>
        Go
      </Button>,
    );
    const link = screen.getByText("Go");
    expect(link.getAttribute("aria-disabled")).toBe("true");
    expect(link.getAttribute("tabindex")).toBe("-1");
    expect(link.hasAttribute("type")).toBe(false);
  });
});
