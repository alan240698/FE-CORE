import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef, useState } from "react";
import { Menu, MenuItem } from "./menu";

function Harness({ onSelect = vi.fn() }: { onSelect?: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <div ref={anchorRef}>
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls="test-menu"
          onClick={() => setOpen((value) => !value)}
        >
          trigger
        </button>
      </div>
      <input aria-label="elsewhere" />
      <Menu
        id="test-menu"
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={anchorRef}
        ariaLabel="Actions"
      >
        <MenuItem checked onSelect={() => onSelect("rename")}>
          Rename
        </MenuItem>
        <MenuItem checked={false} onSelect={() => onSelect("duplicate")}>
          Duplicate
        </MenuItem>
        <MenuItem disabled onSelect={() => onSelect("disabled")}>
          Download
        </MenuItem>
        <MenuItem onSelect={() => onSelect("delete")}>Delete</MenuItem>
      </Menu>
    </>
  );
}

async function openMenu(onSelect?: (name: string) => void) {
  render(<Harness onSelect={onSelect} />);
  const trigger = screen.getByRole("button", { name: "trigger" });
  trigger.focus();
  fireEvent.click(trigger);
  const menu = screen.getByRole("menu", { name: "Actions" });
  await waitFor(() => expect(document.activeElement?.textContent).toBe("Rename"));
  return { trigger, menu };
}

const focusedText = () => document.activeElement?.textContent;

describe("Menu", () => {
  it("takes an id for the trigger's aria-controls", async () => {
    const { menu } = await openMenu();

    expect(menu.id).toBe("test-menu");
  });

  it("marks checked entries as menuitemradio with aria-checked", async () => {
    await openMenu();

    const radios = screen.getAllByRole("menuitemradio");
    expect(radios.map((item) => item.getAttribute("aria-checked"))).toEqual(["true", "false"]);
    expect(screen.getByRole("menuitem", { name: "Delete" }).hasAttribute("aria-checked")).toBe(
      false,
    );
  });

  it("moves with arrows (wrapping, skipping disabled), Home/End and typeahead", async () => {
    const { menu } = await openMenu();

    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focusedText()).toBe("Duplicate");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focusedText()).toBe("Delete");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(focusedText()).toBe("Rename");
    fireEvent.keyDown(menu, { key: "End" });
    expect(focusedText()).toBe("Delete");
    fireEvent.keyDown(menu, { key: "Home" });
    expect(focusedText()).toBe("Rename");
    fireEvent.keyDown(menu, { key: "d" });
    expect(focusedText()).toBe("Duplicate");
    fireEvent.keyDown(menu, { key: "d" });
    expect(focusedText()).toBe("Delete");
  });

  it("closes on Escape (marked handled) and returns focus to the trigger", async () => {
    const { trigger, menu } = await openMenu();

    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => {
      menu.dispatchEvent(escape);
    });

    expect(escape.defaultPrevented).toBe(true);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on Tab instead of letting focus leave the page", async () => {
    const { trigger, menu } = await openMenu();

    fireEvent.keyDown(menu, { key: "Tab" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on an outside press without stealing focus from where it went", async () => {
    await openMenu();
    const elsewhere = screen.getByRole("textbox", { name: "elsewhere" });

    act(() => {
      fireEvent.pointerDown(elsewhere);
      elsewhere.focus();
    });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(elsewhere);
  });

  it("closes, then runs the item's onSelect", async () => {
    const onSelect = vi.fn();
    await openMenu(onSelect);

    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));

    expect(onSelect).toHaveBeenCalledWith("delete");
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
