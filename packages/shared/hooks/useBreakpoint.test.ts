import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useBreakpoint } from "./useBreakpoint";

/**
 * jsdom lacks `window.matchMedia`; each test supplies a MediaQueryList-shaped mock that
 * can fire "change", so the hook's event wiring is exercised, not just its first read.
 */
function mockMatchMedia(initiallyMatches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  const mql = {
    matches: initiallyMatches,
    media: "",
    addEventListener: (_: "change", listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_: "change", listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener);
    },
  };

  const fireChange = (matches: boolean) => {
    mql.matches = matches;
    listeners.forEach((listener) => listener({ matches } as MediaQueryListEvent));
  };

  return { mql, fireChange, listenerCount: () => listeners.size };
}

describe("useBreakpoint", () => {
  let matchMediaSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    matchMediaSpy = vi.fn();
    vi.stubGlobal("matchMedia", matchMediaSpy);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // `renderHook` renders client-side from the start, so the server/first-paint `false`
  // can't be observed here. Tested: the right query is read and stays in sync.

  it("corrects to the real value right after mount (post-effect)", async () => {
    const { mql } = mockMatchMedia(true);
    matchMediaSpy.mockReturnValue(mql);

    const { result } = renderHook(() => useBreakpoint("md"));

    await act(async () => {});

    expect(matchMediaSpy).toHaveBeenCalledWith("(min-width: 768px)");
    expect(result.current).toBe(true);
  });

  it("updates when the viewport crosses the breakpoint (resize)", async () => {
    const { mql, fireChange } = mockMatchMedia(false);
    matchMediaSpy.mockReturnValue(mql);

    const { result } = renderHook(() => useBreakpoint("lg"));
    await act(async () => {});
    expect(result.current).toBe(false);

    act(() => {
      fireChange(true);
    });
    expect(result.current).toBe(true);
  });

  it("removes its listener on unmount (no leak)", async () => {
    const { mql, listenerCount } = mockMatchMedia(false);
    matchMediaSpy.mockReturnValue(mql);

    const { unmount } = renderHook(() => useBreakpoint("sm"));
    await act(async () => {});
    expect(listenerCount()).toBe(1);

    unmount();
    expect(listenerCount()).toBe(0);
  });
});
