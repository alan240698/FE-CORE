import { describe, it, expect, afterEach, beforeAll, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { LocaleProvider, useLocale } from "@archetype/i18n";
import { useCache } from "../../../hooks/useCache";
import { WorkspaceChrome } from "./workspace-chrome";
import type { WorkspaceChromeProps } from "./workspace-chrome";

function makeRouter() {
  return { push: vi.fn(), back: vi.fn(), forward: vi.fn() };
}

/** Lets a test flip the locale from outside the chrome. */
let switchToVietnamese: () => void = () => {};
function LocaleHandle() {
  const { setLocale } = useLocale();
  switchToVietnamese = () => setLocale("vi");
  return null;
}

function renderChrome(props: Partial<WorkspaceChromeProps> = {}) {
  const router = props.router ?? makeRouter();
  const assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign, protocol: "http:" });

  render(
    <LocaleProvider initialLocale="en" initialTimeZone="UTC">
      <LocaleHandle />
      <WorkspaceChrome zone="shell" currentPageId="home" router={router} {...props}>
        <p>page content</p>
      </WorkspaceChrome>
    </LocaleProvider>,
  );
  return { router, assign };
}

function sidebarNav(name = "Pages") {
  return screen.getByRole("navigation", { name });
}

// Browser APIs the layout components use that jsdom doesn't implement.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  // A desktop-width viewport: no media query matches the mobile layout.
  window.matchMedia = vi.fn((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("WorkspaceChrome", () => {
  it("renders the page inside the chrome with every workspace page in the sidebar", () => {
    renderChrome();

    expect(screen.getByText("page content")).toBeTruthy();
    expect(within(sidebarNav()).getByText("Home")).toBeTruthy();
    expect(within(sidebarNav()).getByText("IT Ticket")).toBeTruthy();
  });

  it("opens a page of ANOTHER zone with a full page load, never the router", () => {
    const { router, assign } = renderChrome({ zone: "shell", currentPageId: "home" });

    fireEvent.click(within(sidebarNav()).getByText("IT Ticket"));

    expect(assign).toHaveBeenCalledWith("/it-ticket");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("opens a page of the SAME zone with the router, relative to the zone's basePath", () => {
    const { router, assign } = renderChrome({
      zone: "it-ticket",
      basePath: "/it-ticket",
      currentPageId: "it-ticket",
    });

    fireEvent.click(within(sidebarNav()).getByText("IT Ticket"));
    expect(router.push).toHaveBeenCalledWith("/");

    fireEvent.click(within(sidebarNav()).getByText("Home"));
    expect(assign).toHaveBeenCalledWith("/");
  });

  it("shows the signed-in user's name, or the guest wording", () => {
    renderChrome({ accountName: "Nguyen Van A" });
    expect(screen.getByText("Nguyen Van A")).toBeTruthy();
  });

  it("falls back to the guest wording without a user", () => {
    renderChrome();
    expect(screen.getByText("Guest")).toBeTruthy();
  });

  it("follows the language switcher without a reload", () => {
    renderChrome();

    act(() => switchToVietnamese());

    expect(within(sidebarNav("Trang")).getByText("Trang chủ")).toBeTruthy();
  });

  it("hides pages the user's menu doesn't grant, but always shows home and the current page", () => {
    renderChrome({ grantedPaths: new Set<string>() });

    expect(within(sidebarNav()).queryByText("IT Ticket")).toBeNull();
    expect(within(sidebarNav()).getByText("Home")).toBeTruthy();
  });

  it("shows a granted page", () => {
    renderChrome({ grantedPaths: new Set(["/it-ticket"]) });
    expect(within(sidebarNav()).getByText("IT Ticket")).toBeTruthy();
  });

  it("shows only home and the current page while permissions are unknown (null)", () => {
    renderChrome({ zone: "it-ticket", currentPageId: "it-ticket", grantedPaths: null });

    expect(within(sidebarNav()).getByText("IT Ticket")).toBeTruthy();
    expect(within(sidebarNav()).getByText("Home")).toBeTruthy();
  });

  it("signs out: clears the shared cache, then calls onSignOut", () => {
    const cached = renderHook(() => useCache<string>("user-data"));
    act(() => cached.result.current[1]("previous user's value"));
    const onSignOut = vi.fn();
    renderChrome({ onSignOut });

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    });

    expect(cached.result.current[0]).toBeUndefined();
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("has no sign-out button without onSignOut", () => {
    renderChrome();
    expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
  });

  it("sign-out also removes the signed-in user's stored workspace", () => {
    localStorage.setItem("archetype.workspace.v2:user-a", "{}");
    localStorage.setItem("archetype.workspace.v2:user-b", "{}");
    renderChrome({ onSignOut: vi.fn(), accountId: "user-a" });

    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    });

    expect(localStorage.getItem("archetype.workspace.v2:user-a")).toBeNull();
    expect(localStorage.getItem("archetype.workspace.v2:user-b")).toBe("{}");
  });
});
