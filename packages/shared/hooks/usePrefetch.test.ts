import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePrefetch } from "./usePrefetch";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("usePrefetch", () => {
  it("does not fire immediately on mouse enter", () => {
    const onIntent = vi.fn();
    const { result } = renderHook(() => usePrefetch({ onIntent, delayMs: 150 }));

    act(() => result.current.onMouseEnter());

    expect(onIntent).not.toHaveBeenCalled();
  });

  it("fires once the dwell delay elapses", () => {
    const onIntent = vi.fn();
    const { result } = renderHook(() => usePrefetch({ onIntent, delayMs: 150 }));

    act(() => result.current.onMouseEnter());
    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(onIntent).toHaveBeenCalledTimes(1);
  });

  it("cancels on mouse leave before the delay elapses", () => {
    const onIntent = vi.fn();
    const { result } = renderHook(() => usePrefetch({ onIntent, delayMs: 150 }));

    act(() => result.current.onMouseEnter());
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => result.current.onMouseLeave());
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(onIntent).not.toHaveBeenCalled();
  });

  it("only fires once across repeated hovers", () => {
    const onIntent = vi.fn();
    const { result } = renderHook(() => usePrefetch({ onIntent, delayMs: 150 }));

    act(() => result.current.onMouseEnter());
    act(() => {
      vi.advanceTimersByTime(150);
    });
    act(() => result.current.onMouseLeave());

    act(() => result.current.onMouseEnter());
    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(onIntent).toHaveBeenCalledTimes(1);
  });

  it("keyboard focus/blur behave the same as mouse enter/leave", () => {
    const onIntent = vi.fn();
    const { result } = renderHook(() => usePrefetch({ onIntent, delayMs: 150 }));

    act(() => result.current.onFocus());
    act(() => {
      vi.advanceTimersByTime(100);
    });
    act(() => result.current.onBlur());
    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(onIntent).not.toHaveBeenCalled();
  });

  it("clears its pending timer on unmount", () => {
    const onIntent = vi.fn();
    const { result, unmount } = renderHook(() => usePrefetch({ onIntent, delayMs: 150 }));

    act(() => result.current.onMouseEnter());
    unmount();
    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(onIntent).not.toHaveBeenCalled();
  });

  it("hover then focus keeps one timer, so leaving cancels it and it fires at most once", () => {
    const onIntent = vi.fn();
    const { result } = renderHook(() => usePrefetch({ onIntent, delayMs: 150 }));

    act(() => {
      result.current.onMouseEnter();
      result.current.onFocus();
    });
    act(() => {
      result.current.onMouseLeave();
      vi.advanceTimersByTime(300);
    });
    expect(onIntent).not.toHaveBeenCalled();

    act(() => {
      result.current.onMouseEnter();
      result.current.onFocus();
      vi.advanceTimersByTime(300);
    });
    expect(onIntent).toHaveBeenCalledTimes(1);
  });
});
