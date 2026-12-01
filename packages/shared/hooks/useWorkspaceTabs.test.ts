import { describe, it, expect, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useWorkspaceTabs } from "./useWorkspaceTabs";

afterEach(() => {
  localStorage.clear();
});

describe("useWorkspaceTabs", () => {
  it("opens with only the current page as a tab, active", () => {
    const { result } = renderHook(() => useWorkspaceTabs("home"));
    expect(result.current.tabIds).toEqual(["home"]);
    expect(result.current.activeTabId).toBe("home");
  });

  it("adds a page to the open tabs the first time it becomes the current page", () => {
    const { result, rerender } = renderHook(({ pageId }) => useWorkspaceTabs(pageId), {
      initialProps: { pageId: "home" },
    });

    rerender({ pageId: "it-ticket" });

    expect(result.current.tabIds).toEqual(["home", "it-ticket"]);
    expect(result.current.activeTabId).toBe("it-ticket");
  });

  it("records the current page as the most recent, most recent first", () => {
    const { rerender, result } = renderHook(({ pageId }) => useWorkspaceTabs(pageId), {
      initialProps: { pageId: "home" },
    });

    rerender({ pageId: "it-ticket" });

    expect(result.current.recentIds).toEqual(["it-ticket", "home"]);
  });

  it("closing a tab that is not active just removes it", () => {
    const { result, rerender } = renderHook(({ pageId }) => useWorkspaceTabs(pageId), {
      initialProps: { pageId: "home" },
    });
    rerender({ pageId: "it-ticket" });
    // Switching back to "home" keeps both tabs open; "it-ticket" is still open but inactive.
    rerender({ pageId: "home" });

    act(() => result.current.closeTab("it-ticket"));

    expect(result.current.tabIds).toEqual(["home"]);
    expect(result.current.activeTabId).toBe("home");
  });

  it("closing the active tab moves `activeTabId` to its neighbour, without touching the real route", () => {
    const { result, rerender } = renderHook(({ pageId }) => useWorkspaceTabs(pageId), {
      initialProps: { pageId: "home" },
    });
    rerender({ pageId: "it-ticket" });

    act(() => result.current.closeTab("it-ticket"));

    // The hook never navigates (see its own doc comment) - it only updates which tab
    // SHOULD be active; the real route ("it-ticket", passed back in via `pageId`)
    // hasn't changed in this test, so the two are now expected to disagree - that
    // disagreement is exactly what the caller's own effect is supposed to act on.
    expect(result.current.tabIds).toEqual(["home"]);
    expect(result.current.activeTabId).toBe("home");
  });

  it("never closes the last open tab", () => {
    const { result } = renderHook(() => useWorkspaceTabs("home"));

    act(() => result.current.closeTab("home"));

    expect(result.current.tabIds).toEqual(["home"]);
  });

  it("pins and unpins a page", () => {
    const { result } = renderHook(() => useWorkspaceTabs("home"));

    act(() => result.current.pinPage("home"));
    expect(result.current.pinnedIds).toEqual(["home"]);

    act(() => result.current.unpinPage("home"));
    expect(result.current.pinnedIds).toEqual([]);
  });

  it("moves a pinned page up or down, clamped at the ends", () => {
    const { result } = renderHook(() => useWorkspaceTabs("home"));
    act(() => {
      result.current.pinPage("home");
      result.current.pinPage("it-ticket");
    });
    expect(result.current.pinnedIds).toEqual(["home", "it-ticket"]);

    act(() => result.current.movePin("it-ticket", -1));
    expect(result.current.pinnedIds).toEqual(["it-ticket", "home"]);

    // Already first - moving it up again is a no-op, not an out-of-range crash.
    act(() => result.current.movePin("it-ticket", -1));
    expect(result.current.pinnedIds).toEqual(["it-ticket", "home"]);
  });

  it("persists across remounts (e.g. a cross-zone hard navigation) via localStorage", () => {
    const first = renderHook(() => useWorkspaceTabs("home"));
    act(() => first.result.current.pinPage("home"));
    first.unmount();

    const second = renderHook(() => useWorkspaceTabs("home"));

    expect(second.result.current.pinnedIds).toEqual(["home"]);
  });
});
