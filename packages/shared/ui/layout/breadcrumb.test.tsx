import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Breadcrumb } from "./breadcrumb";
import type { BreadcrumbProps } from "./breadcrumb";

function renderBreadcrumb(props: Partial<BreadcrumbProps> = {}) {
  return render(
    <Breadcrumb
      items={[{ label: "Archetype", onSelect: vi.fn() }, { label: "A very long page name" }]}
      ariaLabel="Breadcrumb"
      backLabel="Back"
      forwardLabel="Forward"
      {...props}
    />,
  );
}

describe("Breadcrumb", () => {
  it("is an ordered list in a labelled nav, with decorative separators", () => {
    renderBreadcrumb();

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const items = within(nav).getAllByRole("listitem");

    expect(items).toHaveLength(2);
    expect(within(nav).getByRole("list").tagName).toBe("OL");
    expect(within(nav).getByText("/").getAttribute("aria-hidden")).toBe("true");
  });

  it("marks the last crumb as the current page and gives labels a tooltip", () => {
    renderBreadcrumb();

    const current = screen.getByText("A very long page name");
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(current.getAttribute("title")).toBe("A very long page name");
    expect(screen.getByRole("button", { name: "Archetype" }).hasAttribute("aria-current")).toBe(
      false,
    );
  });

  it("marks a clickable last crumb as current too", () => {
    const onSelect = vi.fn();
    renderBreadcrumb({ items: [{ label: "Home", onSelect }] });

    const crumb = screen.getByRole("button", { name: "Home" });
    expect(crumb.getAttribute("aria-current")).toBe("page");

    fireEvent.click(crumb);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("renders back/forward only with a handler, disabled when there is nowhere to go", () => {
    const onBack = vi.fn();
    renderBreadcrumb({ onBack, canGoBack: false });

    expect((screen.getByRole("button", { name: "Back" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "Forward" })).toBeNull();
  });

  it("draws no empty nav landmark without items", () => {
    renderBreadcrumb({ items: [] });

    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
