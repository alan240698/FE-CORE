import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { CommandPalette } from "./command-palette";
import type { CommandPaletteItem } from "./command-palette";

const LABELS = {
  dialogLabel: "Quick search",
  searchLabel: "Search",
  resultsLabel: "Results",
  placeholder: "Type to search",
  emptyMessage: "Nothing found",
  escapeHint: "Esc",
};

const ITEMS: CommandPaletteItem[] = [
  { id: "home", label: "Trang chủ", group: "Pages" },
  { id: "settings", label: "Settings", group: "Admin" },
  { id: "tickets", label: "Tickets", group: "Pages" },
  { id: "id with spaces", label: "Đơn nghỉ phép", group: "Admin" },
];

function Harness({ onSelect = vi.fn() }: { onSelect?: (item: CommandPaletteItem) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        open palette
      </button>
      <main data-testid="page">page</main>
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        items={ITEMS}
        onSelect={onSelect}
        labels={LABELS}
      />
    </>
  );
}

function openPalette(onSelect?: (item: CommandPaletteItem) => void) {
  render(<Harness onSelect={onSelect} />);
  const opener = screen.getByRole("button", { name: "open palette" });
  opener.focus();
  fireEvent.click(opener);
  return { opener, input: screen.getByRole("combobox", { name: "Search" }) };
}

function optionLabels() {
  return screen.getAllByRole("option").map((option) => option.textContent);
}

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("CommandPalette", () => {
  it("is a labelled modal dialog that focuses the search field", () => {
    const { input } = openPalette();

    const dialog = screen.getByRole("dialog", { name: "Quick search" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(input);
  });

  it("makes the page behind inert, locks scroll, and undoes both on close", () => {
    const { input } = openPalette();
    const pageRoot = screen.getByTestId("page").parentElement as HTMLElement;

    expect(pageRoot.hasAttribute("inert")).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(input, { key: "Escape" });

    expect(pageRoot.hasAttribute("inert")).toBe(false);
    expect(document.body.style.overflow).toBe("");
  });

  it("closes on Escape, marks it handled, and returns focus to the opener", () => {
    const { opener, input } = openPalette();

    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => {
      input.dispatchEvent(escape);
    });

    expect(escape.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("lists options in display (grouped) order and arrows follow it with wraparound", () => {
    const { input } = openPalette();

    expect(optionLabels()).toEqual(["Trang chủ", "Tickets", "Settings", "Đơn nghỉ phép"]);

    const activeLabel = () =>
      document.getElementById(input.getAttribute("aria-activedescendant") ?? "")?.textContent;

    expect(activeLabel()).toBe("Trang chủ");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(activeLabel()).toBe("Tickets");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(activeLabel()).toBe("Đơn nghỉ phép");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it("uses valid option ids even when an item id has spaces", () => {
    openPalette();

    for (const option of screen.getAllByRole("option")) {
      expect(option.id).not.toMatch(/\s/);
    }
  });

  it("matches without diacritics or case", () => {
    const { input } = openPalette();

    fireEvent.change(input, { target: { value: "trang chu" } });
    expect(optionLabels()).toEqual(["Trang chủ"]);

    fireEvent.change(input, { target: { value: "DON nghi" } });
    expect(optionLabels()).toEqual(["Đơn nghỉ phép"]);
  });

  it("announces the empty state in a status region and collapses the combobox", () => {
    const { input } = openPalette();

    fireEvent.change(input, { target: { value: "zzz" } });

    expect(screen.getByRole("status").textContent).toBe("Nothing found");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("selects the active option on Enter, but not while an IME is composing", () => {
    const onSelect = vi.fn();
    const { input } = openPalette(onSelect);

    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onSelect).toHaveBeenCalledWith(ITEMS[2]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
