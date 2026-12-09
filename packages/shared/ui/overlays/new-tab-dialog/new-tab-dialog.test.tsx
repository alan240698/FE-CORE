import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { House, LayoutGrid } from "lucide-react";
import { useState } from "react";
import { NewTabDialog } from "./new-tab-dialog";
import type { NewTabArea, NewTabDialogLabels } from "./new-tab-dialog";
import { actionKey, pageIdOfKey, pageKey, searchPages } from "./search";

const LABELS: NewTabDialogLabels = {
  dialogAriaLabel: "New tab",
  searchAriaLabel: "Search",
  searchPlaceholder: "Search pages",
  escapeHint: "Esc",
  areasAriaLabel: "Areas",
  pagesAriaLabel: "Pages",
  noMatchesMessage: (query) => `No match for ${query}`,
  noPagesInAreaMessage: "No pages",
  noAreasMessage: "Nothing to open",
  pagesHeading: (count) => `Pages ${count}`,
  actionsHeading: (count) => `Actions ${count}`,
  plannedBadgeLabel: "Planned",
  openInNewTabLabel: "Open",
  plannedLabel: "Planned",
  keyCapabilitiesHeading: "Capabilities",
  plannedCapabilitiesHeading: "Planned capabilities",
  moreCapabilitiesLabel: (count) => `+${count}`,
  viewAllActionsLabel: (count) => `All ${count}`,
  hideActionsLabel: "Hide",
  backLabel: "Back",
  closeLabel: "Close",
  openAPageTitle: "Open a page",
  businessAreasHeading: "Areas",
};

const AREAS: NewTabArea[] = [
  {
    id: "core",
    label: "Core",
    icon: LayoutGrid,
    pages: [
      { id: "home", label: "Trang chủ", description: "Start", icon: House },
      { id: "a:b", label: "Tickets", description: "IT", actions: ["Tạo phiếu"] },
      { id: "leave", label: "Đơn nghỉ phép", description: "HR" },
    ],
  },
];

function stubViewport(desktop: boolean) {
  window.matchMedia = vi.fn((query: string) => ({
    matches: desktop,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function Harness({
  areas = AREAS,
  onOpen = vi.fn(),
}: {
  areas?: NewTabArea[];
  onOpen?: (pageId: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        new tab
      </button>
      <main data-testid="page">page</main>
      {open ? (
        <NewTabDialog
          areas={areas}
          labels={LABELS}
          onOpen={(pageId) => {
            onOpen(pageId);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </>
  );
}

function openDialog(props: Parameters<typeof Harness>[0] = {}) {
  render(<Harness {...props} />);
  const opener = screen.getByRole("button", { name: "new tab" });
  opener.focus();
  fireEvent.click(opener);
  return { opener };
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  stubViewport(true);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("NewTabDialog (desktop)", () => {
  it("focuses the search, inerts the page, and on Escape closes and refocuses the opener", () => {
    const { opener } = openDialog();
    const input = screen.getByRole("textbox", { name: "Search" });
    const pageRoot = screen.getByTestId("page").parentElement as HTMLElement;

    expect(document.activeElement).toBe(input);
    expect(screen.getByTestId("page").hasAttribute("inert")).toBe(true);

    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => {
      input.dispatchEvent(escape);
    });

    expect(escape.defaultPrevented).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(pageRoot.querySelector("[inert]")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("finds pages without diacritics and highlights the original text", () => {
    openDialog();
    const input = screen.getByRole("textbox", { name: "Search" });

    fireEvent.change(input, { target: { value: "trang chu" } });

    const pages = screen.getByRole("navigation", { name: "Pages" });
    expect(within(pages).getByText("Trang chủ", { selector: "mark" })).toBeTruthy();
  });

  it("announces the empty search result", () => {
    openDialog();

    fireEvent.change(screen.getByRole("textbox", { name: "Search" }), {
      target: { value: "zzz" },
    });

    expect(screen.getByRole("status").textContent).toBe("No match for zzz");
  });

  it("moves the selection with arrows (announced) and opens it with Enter", () => {
    const onOpen = vi.fn();
    openDialog({ onOpen });
    const input = screen.getByRole("textbox", { name: "Search" });

    expect(screen.getByRole("status").textContent).toBe("Trang chủ");
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getByRole("status").textContent).toBe("Tickets");
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(screen.getByRole("status").textContent).toBe("Đơn nghỉ phép");

    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    expect(onOpen).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onOpen).toHaveBeenCalledWith("leave");
  });

  it("leaves Enter on a focused button to that button", () => {
    const onOpen = vi.fn();
    openDialog({ onOpen });

    const areaButton = screen.getByRole("button", { name: "Core" });
    fireEvent.keyDown(areaButton, { key: "Enter" });

    expect(onOpen).not.toHaveBeenCalled();
  });

  it("shows a focusable modal empty state when nothing is listed", () => {
    openDialog({ areas: [] });

    const dialog = screen.getByRole("dialog", { name: "New tab" });
    expect(document.activeElement).toBe(dialog);
    expect(screen.getByText("Nothing to open")).toBeTruthy();
  });
});

describe("NewTabDialog (mobile)", () => {
  it("focuses the sheet (no keyboard pop-up) and keeps focus inside across layers", () => {
    stubViewport(false);
    openDialog();

    const sheet = screen.getByRole("dialog", { name: "Open a page" });
    expect(document.activeElement).toBe(sheet);

    fireEvent.click(screen.getByRole("button", { name: /Core/ }));

    const pagesLayer = screen.getByRole("dialog", { name: "Core" });
    expect(document.activeElement).toBe(pagesLayer);

    fireEvent.keyDown(pagesLayer, { key: "Escape" });
    expect(screen.getByRole("dialog", { name: "Open a page" })).toBeTruthy();
  });
});

describe("search keys", () => {
  it("round-trips page ids that contain the separator", () => {
    expect(pageIdOfKey(pageKey("a:b"))).toBe("a:b");
    expect(pageIdOfKey(actionKey("a:b", "x:y"))).toBe("a:b");
  });

  it("ranks actions without diacritics", () => {
    const { actions } = searchPages(AREAS, "tao phieu", () => true);

    expect(actions.map((action) => action.actionName)).toEqual(["Tạo phiếu"]);
  });
});
