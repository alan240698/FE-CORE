import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SidebarRecents } from "./sidebar-recents";

afterEach(() => {
  window.localStorage.clear();
});

const ITEMS = ["a", "b", "c"].map((id) => ({ id, label: id.toUpperCase(), onSelect: vi.fn() }));

describe("SidebarRecents", () => {
  it("renders nothing without items (or with a non-positive max)", () => {
    const { container, rerender } = render(<SidebarRecents items={[]} label="Recents" />);
    expect(container.innerHTML).toBe("");

    rerender(<SidebarRecents items={ITEMS} max={-1} label="Recents" />);
    expect(container.innerHTML).toBe("");
  });

  it("shows at most `max` items", () => {
    render(<SidebarRecents items={ITEMS} max={2} label="Recents" />);

    expect(screen.getByRole("button", { name: "A" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "C" })).toBeNull();
  });

  it("stores the open state under a fixed id, not the translated label", () => {
    render(<SidebarRecents items={ITEMS} label="Gần đây" />);

    fireEvent.click(screen.getByRole("button", { name: "Gần đây" }));

    expect(window.localStorage.getItem("archetype.sidebar.group.recents")).toBe("1");
  });
});
