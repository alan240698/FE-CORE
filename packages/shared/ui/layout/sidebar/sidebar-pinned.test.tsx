import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { SidebarPinned } from "./sidebar-pinned";
import type { SidebarPinnedItem, SidebarPinnedLabels } from "./sidebar-pinned";

const LABELS: SidebarPinnedLabels = {
  heading: "Pinned",
  emptyMessage: "Nothing pinned",
  sectionAriaLabel: "Pinned pages",
  editLabel: "Edit pins",
  doneEditingLabel: "Done",
  moveUpLabel: (label) => `Move up: ${label}`,
  moveDownLabel: (label) => `Move down: ${label}`,
  unpinLabel: (label) => `Unpin: ${label}`,
};

function makeItem(id: string): SidebarPinnedItem {
  return { id, label: id, onSelect: vi.fn() };
}

function Harness({ initial = ["A", "B", "C"] }: { initial?: string[] }) {
  const [ids, setIds] = useState(initial);
  return (
    <>
      <SidebarPinned
        items={ids.map(makeItem)}
        labels={LABELS}
        onUnpin={(id) => setIds((current) => current.filter((value) => value !== id))}
        onMove={(id, by) =>
          setIds((current) => {
            const from = current.indexOf(id);
            const next = [...current];
            next.splice(from, 1);
            next.splice(from + by, 0, id);
            return next;
          })
        }
      />
      <button type="button" onClick={() => setIds(["D"])}>
        pin D
      </button>
    </>
  );
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

describe("SidebarPinned", () => {
  it("names the edit toggle by its state, without aria-pressed", () => {
    render(<Harness />);

    fireEvent.click(button("Edit pins"));

    expect(button("Done").hasAttribute("aria-pressed")).toBe(false);
  });

  it("moves focus to the next row after an unpin, or the previous one at the end", () => {
    render(<Harness />);
    fireEvent.click(button("Edit pins"));

    fireEvent.click(button("Unpin: B"));
    expect(document.activeElement).toBe(button("Unpin: C"));

    fireEvent.click(button("Unpin: C"));
    expect(document.activeElement).toBe(button("Unpin: A"));
  });

  it("keeps focus on the moved pin, switching direction once it hits the top", () => {
    render(<Harness />);
    fireEvent.click(button("Edit pins"));

    fireEvent.click(button("Move up: C"));
    expect(document.activeElement).toBe(button("Move up: C"));

    fireEvent.click(button("Move up: C"));
    expect(document.activeElement).toBe(button("Move down: C"));
  });

  it("leaves edit mode once the last pin is gone", () => {
    render(<Harness initial={["A"]} />);
    fireEvent.click(button("Edit pins"));
    fireEvent.click(button("Unpin: A"));

    expect(screen.getByText("Nothing pinned")).toBeTruthy();

    fireEvent.click(button("pin D"));
    expect(button("Edit pins")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Unpin: D" })).toBeNull();
  });
});
