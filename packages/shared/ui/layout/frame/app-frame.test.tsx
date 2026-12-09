import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { AppFrame } from "./app-frame";
import { AppHeader } from "./app-header";
import { Menu, MenuItem } from "../../overlays/menu";

// A controllable `matchMedia`: one MediaQueryList per query, `setDesktop` fires `change`.
let desktop = false;
const lists = new Map<
  string,
  { listeners: Set<() => void>; addEventListener: ReturnType<typeof vi.fn> }
>();

function installMatchMedia() {
  lists.clear();
  window.matchMedia = vi.fn((query: string) => {
    let entry = lists.get(query);
    if (!entry) {
      const listeners = new Set<() => void>();
      entry = {
        listeners,
        addEventListener: vi.fn((_type: string, listener: () => void) => listeners.add(listener)),
      };
      lists.set(query, entry);
    }
    const current = entry;
    return {
      get matches() {
        return query.includes("min-width") ? desktop : false;
      },
      media: query,
      onchange: null,
      addEventListener: current.addEventListener,
      removeEventListener: vi.fn((_type: string, listener: () => void) =>
        current.listeners.delete(listener),
      ),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    } as unknown as MediaQueryList; // Only the members the hooks read; the rest is unused.
  });
}

function setDesktop(value: boolean) {
  desktop = value;
  act(() => lists.forEach((entry) => entry.listeners.forEach((notify) => notify())));
}

function ProductMenu() {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={anchor} type="button" aria-expanded={open} onClick={() => setOpen(true)}>
        Products
      </button>
      <Menu open={open} onClose={() => setOpen(false)} anchorRef={anchor} ariaLabel="Products">
        <MenuItem onSelect={() => {}}>Home</MenuItem>
      </Menu>
    </>
  );
}

function renderFrame(aside?: ReactNode) {
  return render(
    <AppFrame
      sidebarDialogLabel="Navigation"
      sidebar={
        <aside aria-label="Navigation">
          <ProductMenu />
          <nav aria-label="Pages">
            <button type="button">Home</button>
            <button type="button" aria-expanded={false}>
              Group
            </button>
          </nav>
        </aside>
      }
      header={<AppHeader newTabLabel="New tab" openNavigationLabel="Open navigation" />}
      aside={aside}
    >
      <p>page</p>
    </AppFrame>,
  );
}

function openDrawer() {
  fireEvent.click(screen.getByRole("button", { name: "Open navigation" }));
  return screen.getByRole("dialog", { name: "Navigation" });
}

beforeEach(() => {
  desktop = false;
  installMatchMedia();
  window.requestAnimationFrame = (callback) => {
    callback(0);
    return 0;
  };
});

afterEach(() => {
  document.body.style.overflow = "";
});

describe("AppFrame", () => {
  it("shares one media query listener between frames (useMediaQuery)", () => {
    render(
      <>
        <AppFrame sidebarDialogLabel="A" sidebar={null}>
          a
        </AppFrame>
        <AppFrame sidebarDialogLabel="B" sidebar={null}>
          b
        </AppFrame>
      </>,
    );

    const desktopList = lists.get("(min-width: 768px)");
    expect(desktopList?.addEventListener).toHaveBeenCalledTimes(1);
  });

  it("puts only the page in <main>, so the header stays outside it", () => {
    renderFrame();

    const main = screen.getByRole("main");
    expect(main.textContent).toBe("page");
    expect(main.contains(screen.getByRole("banner"))).toBe(false);
  });

  it("opens the drawer as a modal dialog and makes the rest inert", () => {
    renderFrame(<div>assistant</div>);

    const opener = screen.getByRole("button", { name: "Open navigation" });
    expect(opener.getAttribute("aria-haspopup")).toBe("dialog");

    const dialog = openDrawer();

    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(dialog.hasAttribute("inert")).toBe(false);
    expect(screen.getByText("page").closest("[inert]")).not.toBeNull();
    expect(screen.getByText("assistant").closest("[inert]")).not.toBeNull();
    expect(document.body.style.overflow).toBe("hidden");
  });

  it("closes on Escape, restores focus and the body scroll", () => {
    renderFrame();
    const opener = screen.getByRole("button", { name: "Open navigation" });
    opener.focus();
    openDrawer();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(document.body.style.overflow).toBe("");
    expect(screen.getByText("page").closest("[inert]")).toBeNull();
  });

  it("leaves the drawer open when an inner menu handles Escape", () => {
    renderFrame();
    openDrawer();
    fireEvent.click(screen.getByRole("button", { name: "Products" }));
    expect(screen.getByRole("menu", { name: "Products" })).toBeTruthy();

    fireEvent.keyDown(screen.getByRole("menuitem", { name: "Home" }), { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("closes after a navigation row or a menu entry, not after a group toggle", () => {
    renderFrame();
    openDrawer();

    fireEvent.click(screen.getByRole("button", { name: "Group" }));
    expect(screen.getByRole("dialog")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Products" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Home" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    openDrawer();
    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("drops modal behaviour on reaching desktop and doesn't reopen on shrinking back", () => {
    renderFrame();
    openDrawer();

    setDesktop(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.style.overflow).toBe("");

    setDesktop(false);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("keeps the closed phone drawer out of the tab order, but not the desktop sidebar", () => {
    renderFrame();
    const sidebar = screen.getByRole("complementary", { name: "Navigation" });
    expect(sidebar.closest("[inert]")).not.toBeNull();

    setDesktop(true);
    expect(sidebar.closest("[inert]")).toBeNull();
  });
});
