import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { TabStrip } from "./tab-strip";
import type { TabStripAction, TabStripTab } from "./tab-strip";

const TABS: TabStripTab[] = [
  { id: "home", label: "Home" },
  { id: 'say "hi"', label: "Quoted" },
  { id: "tickets", label: "Tickets" },
];

let reducedMotion = false;

beforeEach(() => {
  reducedMotion = false;
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollBy = vi.fn();
  window.requestAnimationFrame = (callback) => {
    callback(0);
    return 0;
  };
  window.matchMedia = vi.fn((query: string) => ({
    matches: query.includes("reduce") ? reducedMotion : false,
    media: query,
  })) as unknown as typeof window.matchMedia; // Only `matches` is read.
});

interface HarnessProps {
  initialActive?: string;
  onClose?: (id: string) => void;
  contextActions?: (id: string) => TabStripAction[];
}

function Harness({ initialActive = "home", onClose = () => {}, contextActions }: HarnessProps) {
  const [tabs, setTabs] = useState(TABS);
  const [active, setActive] = useState(initialActive);
  return (
    <TabStrip
      tabs={tabs}
      activeId={active}
      onActivate={setActive}
      onClose={(id) => {
        onClose(id);
        setTabs((current) => current.filter((tab) => tab.id !== id));
      }}
      contextActions={contextActions}
      ariaLabel="Open pages"
      scrollLeftLabel="Scroll left"
      scrollRightLabel="Scroll right"
      closeTabLabel="Close tab"
    />
  );
}

function tab(name: string) {
  return screen.getByRole("tab", { name });
}

describe("TabStrip", () => {
  it("uses a roving tabindex on the active tab", () => {
    render(<Harness initialActive="tickets" />);

    expect(tab("Tickets").tabIndex).toBe(0);
    expect(tab("Home").tabIndex).toBe(-1);
    expect(tab("Tickets").getAttribute("aria-selected")).toBe("true");
    expect(tab("Home").getAttribute("aria-keyshortcuts")).toBe("Delete");
  });

  it("falls back to the first tab when no tab is active", () => {
    render(<Harness initialActive="missing" />);

    expect(tab("Home").tabIndex).toBe(0);
  });

  it("moves focus with the arrow keys, Home and End, without activating", () => {
    render(<Harness />);
    tab("Home").focus();

    fireEvent.keyDown(tab("Home"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(tab("Quoted"));

    fireEvent.keyDown(tab("Quoted"), { key: "End" });
    expect(document.activeElement).toBe(tab("Tickets"));

    fireEvent.keyDown(tab("Tickets"), { key: "ArrowRight" });
    expect(document.activeElement).toBe(tab("Home"));

    fireEvent.keyDown(tab("Home"), { key: "ArrowLeft" });
    expect(document.activeElement).toBe(tab("Tickets"));

    fireEvent.keyDown(tab("Tickets"), { key: "Home" });
    expect(document.activeElement).toBe(tab("Home"));

    expect(tab("Home").getAttribute("aria-selected")).toBe("true");
  });

  it("activates the focused tab with Enter", () => {
    render(<Harness />);

    fireEvent.keyDown(tab("Tickets"), { key: "Enter" });

    expect(tab("Tickets").getAttribute("aria-selected")).toBe("true");
  });

  it("closes the focused tab with Delete and keeps focus on its neighbour", () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    tab("Quoted").focus();

    fireEvent.keyDown(tab("Quoted"), { key: "Delete" });

    expect(onClose).toHaveBeenCalledWith('say "hi"');
    expect(screen.queryByRole("tab", { name: "Quoted" })).toBeNull();
    expect(document.activeElement).toBe(tab("Tickets"));
  });

  it("scrolls the active tab into view even when its id holds quotes", () => {
    render(<Harness initialActive='say "hi"' />);

    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it("opens an accessible context menu, runs an action and closes it", () => {
    const pin = vi.fn();
    render(<Harness contextActions={() => [{ label: "Pin to sidebar", onSelect: pin }]} />);

    fireEvent.contextMenu(tab("Tickets"), { clientX: 10, clientY: 10 });
    const menu = screen.getByRole("menu", { name: "Tickets" });
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Pin to sidebar" }));

    expect(pin).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes the context menu on Escape and returns focus to the tab", () => {
    render(<Harness contextActions={() => [{ label: "Pin", onSelect: () => {} }]} />);
    tab("Home").focus();

    // Keyboard-opened (Shift+F10 / menu key): no pointer position.
    fireEvent.contextMenu(tab("Home"));
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Pin" }));

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(tab("Home"));
  });

  it("keeps the native context menu when there are no actions", () => {
    render(<Harness />);

    const event = fireEvent.contextMenu(tab("Home"));

    expect(event).toBe(true);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("TabStrip scroll buttons", () => {
  function overflow(strip: HTMLElement, scrollLeft: number) {
    Object.defineProperties(strip, {
      scrollWidth: { configurable: true, value: 1000 },
      clientWidth: { configurable: true, value: 300 },
      scrollLeft: { configurable: true, writable: true, value: scrollLeft },
    });
    fireEvent.scroll(strip);
  }

  it("shows only the buttons that have somewhere to scroll", () => {
    render(<Harness />);
    const strip = screen.getByRole("tablist", { name: "Open pages" });

    overflow(strip, 0);
    expect(screen.queryByRole("button", { name: "Scroll left" })).toBeNull();
    expect(screen.getByRole("button", { name: "Scroll right" })).toBeTruthy();

    overflow(strip, 700);
    expect(screen.getByRole("button", { name: "Scroll left" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Scroll right" })).toBeNull();
  });

  it("scrolls without animation when the user prefers reduced motion", () => {
    reducedMotion = true;
    render(<Harness />);
    overflow(screen.getByRole("tablist"), 0);

    fireEvent.click(screen.getByRole("button", { name: "Scroll right" }));

    expect(Element.prototype.scrollBy).toHaveBeenCalledWith({ left: 200, behavior: "auto" });
  });
});
