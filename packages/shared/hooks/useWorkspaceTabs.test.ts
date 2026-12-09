import { describe, it, expect, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { clearWorkspaceTabs, useWorkspaceTabs } from "./useWorkspaceTabs";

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

    // The hook never navigates: the active tab now differs from the route (`pageId`), which
    // is what the caller's effect acts on.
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

  it("persists across remounts (e.g. a cross-zone hard navigation) for the same user", () => {
    const first = renderHook(() => useWorkspaceTabs("home", "user-a"));
    act(() => first.result.current.pinPage("home"));
    first.unmount();

    const second = renderHook(() => useWorkspaceTabs("home", "user-a"));

    expect(second.result.current.pinnedIds).toEqual(["home"]);
  });

  it("keeps each user's workspace separate - no one sees another's history", () => {
    const a = renderHook(() => useWorkspaceTabs("it-ticket", "user-a"));
    act(() => a.result.current.pinPage("it-ticket"));
    a.unmount();

    const b = renderHook(() => useWorkspaceTabs("home", "user-b"));

    expect(b.result.current.pinnedIds).toEqual([]);
    expect(b.result.current.recentIds).toEqual(["home"]);
  });

  it("reads and stores nothing while the user is unknown", () => {
    localStorage.setItem("archetype.workspace.v2:user-a", JSON.stringify({ pinnedIds: ["x"] }));

    const { result } = renderHook(() => useWorkspaceTabs("home"));
    act(() => result.current.pinPage("home"));

    expect(result.current.pinnedIds).toEqual(["home"]);
    expect(Object.keys(localStorage)).toEqual(["archetype.workspace.v2:user-a"]);
  });

  it("loads the user's workspace once the session is restored", () => {
    localStorage.setItem(
      "archetype.workspace.v2:user-a",
      JSON.stringify({ tabIds: ["home", "it-ticket"], pinnedIds: ["it-ticket"], recentIds: [] }),
    );

    const { result, rerender } = renderHook(({ scope }) => useWorkspaceTabs("home", scope), {
      initialProps: { scope: undefined as string | undefined },
    });
    expect(result.current.pinnedIds).toEqual([]);

    rerender({ scope: "user-a" });

    expect(result.current.pinnedIds).toEqual(["it-ticket"]);
    expect(result.current.tabIds).toEqual(["home", "it-ticket"]);
    expect(result.current.activeTabId).toBe("home");
  });

  it("removes the unscoped legacy workspace", () => {
    localStorage.setItem("archetype.workspace.v1", JSON.stringify({ pinnedIds: ["x"] }));

    renderHook(() => useWorkspaceTabs("home", "user-a"));

    expect(localStorage.getItem("archetype.workspace.v1")).toBeNull();
  });

  it("ignores tampered stored values and caps their size", () => {
    localStorage.setItem(
      "archetype.workspace.v2:user-a",
      JSON.stringify({
        tabIds: ["home", 42, null, "home", "x".repeat(500)],
        pinnedIds: Array.from({ length: 100 }, (_, i) => `p${i}`),
        recentIds: "not-an-array",
      }),
    );

    const { result } = renderHook(() => useWorkspaceTabs("home", "user-a"));

    expect(result.current.tabIds).toEqual(["home"]);
    expect(result.current.pinnedIds).toHaveLength(20);
    expect(result.current.recentIds).toEqual(["home"]);
  });

  it("clearWorkspaceTabs removes only that user's workspace", () => {
    localStorage.setItem("archetype.workspace.v2:user-a", "{}");
    localStorage.setItem("archetype.workspace.v2:user-b", "{}");

    clearWorkspaceTabs("user-a");

    expect(Object.keys(localStorage)).toEqual(["archetype.workspace.v2:user-b"]);
  });
});
