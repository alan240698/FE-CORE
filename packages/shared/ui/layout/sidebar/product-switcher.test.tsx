import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ProductSwitcher } from "./product-switcher";

beforeEach(() => {
  window.requestAnimationFrame = (callback) => {
    callback(0);
    return 0;
  };
});

const PRODUCTS = [
  { id: "home", name: "Home" },
  { id: "tickets", name: "IT Ticket" },
];

describe("ProductSwitcher", () => {
  it("opens the menu with ArrowDown and focuses the first entry", () => {
    render(
      <ProductSwitcher
        brand="Archetype"
        products={PRODUCTS}
        currentId="home"
        onChange={vi.fn()}
        menuLabel="Products"
      />,
    );

    const trigger = screen.getByRole("button", { name: /Archetype/ });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "Home" }));
  });

  it("gives the truncated names a tooltip and is no menu button without products", () => {
    render(
      <ProductSwitcher
        brand="Archetype"
        products={[]}
        currentId="home"
        onChange={vi.fn()}
        menuLabel="Products"
      />,
    );

    const trigger = screen.getByRole("button", { name: "Archetype" });
    expect(trigger.hasAttribute("aria-haspopup")).toBe(false);
    expect(screen.getByText("Archetype").getAttribute("title")).toBe("Archetype");

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("marks the current product as checked and links the trigger to the menu", () => {
    render(
      <ProductSwitcher
        brand="Archetype"
        products={[
          { id: "a", name: "Alpha" },
          { id: "b", name: "Beta" },
        ]}
        currentId="b"
        onChange={() => {}}
        menuLabel="Products"
      />,
    );
    const trigger = screen.getByRole("button", { expanded: false });
    fireEvent.click(trigger);

    const menu = screen.getByRole("menu", { name: "Products" });
    expect(trigger.getAttribute("aria-controls")).toBe(menu.id);
    expect(screen.getByRole("menuitemradio", { name: "Beta" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    expect(screen.getByRole("menuitemradio", { name: "Alpha" }).getAttribute("aria-checked")).toBe(
      "false",
    );
  });
});
