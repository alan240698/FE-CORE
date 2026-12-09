import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useMediaQuery } from "./useMediaQuery";

interface FakeMediaQueryList {
  matches: boolean;
  addEventListener: (type: string, listener: () => void) => void;
  removeEventListener: (type: string, listener: () => void) => void;
  fire: () => void;
}

function stubMatchMedia(initialMatches: boolean) {
  let listener: (() => void) | undefined;
  const list: FakeMediaQueryList = {
    matches: initialMatches,
    addEventListener: (_type, l) => {
      listener = l;
    },
    removeEventListener: () => {
      listener = undefined;
    },
    fire: () => listener?.(),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => list),
  );
  return list;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useMediaQuery", () => {
  it("reflects whether the query currently matches", () => {
    stubMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(true);
  });

  it("updates when the media query's match state changes", () => {
    const list = stubMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(false);

    list.matches = true;
    act(() => list.fire());

    expect(result.current).toBe(true);
  });

  it("subscribes once, not again on every render", () => {
    const list = stubMatchMedia(false);
    const add = vi.spyOn(list, "addEventListener");
    const remove = vi.spyOn(list, "removeEventListener");

    const { rerender } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    rerender();
    rerender();

    expect(add).toHaveBeenCalledTimes(1);
    expect(remove).not.toHaveBeenCalled();
  });

  it("shares one listener per query and removes it with the last subscriber", () => {
    const list = stubMatchMedia(false);
    const add = vi.spyOn(list, "addEventListener");
    const remove = vi.spyOn(list, "removeEventListener");

    const a = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    const b = renderHook(() => useMediaQuery("(min-width: 1024px)"));
    expect(add).toHaveBeenCalledTimes(1);

    list.matches = true;
    act(() => list.fire());
    expect(a.result.current).toBe(true);
    expect(b.result.current).toBe(true);

    a.unmount();
    expect(remove).not.toHaveBeenCalled();
    b.unmount();
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
