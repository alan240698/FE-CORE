import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useSessionMonitor } from "./useSessionMonitor";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useSessionMonitor", () => {
  it("starts neither idle nor warning", () => {
    const { result } = renderHook(() => useSessionMonitor({ idleMinutes: 1, onIdle: vi.fn() }));

    expect(result.current.isIdle).toBe(false);
    expect(result.current.isWarning).toBe(false);
  });

  it("fires onIdle once the idle duration elapses with no activity", () => {
    const onIdle = vi.fn();
    const { result } = renderHook(() => useSessionMonitor({ idleMinutes: 1, onIdle }));

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(onIdle).toHaveBeenCalledTimes(1);
    expect(result.current.isIdle).toBe(true);
  });

  it("activity resets the idle timer", () => {
    const onIdle = vi.fn();
    renderHook(() => useSessionMonitor({ idleMinutes: 1, onIdle }));

    act(() => {
      vi.advanceTimersByTime(50_000);
    });
    expect(onIdle).not.toHaveBeenCalled();

    act(() => {
      window.dispatchEvent(new Event("mousedown"));
    });

    act(() => {
      vi.advanceTimersByTime(50_000);
    });
    expect(onIdle).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it("fires onWarning before onIdle when warningMinutes is set", () => {
    const onIdle = vi.fn();
    const onWarning = vi.fn();
    const { result } = renderHook(() =>
      useSessionMonitor({ idleMinutes: 1, warningMinutes: 0.5, onIdle, onWarning }),
    );

    act(() => {
      vi.advanceTimersByTime(30_000);
    });

    expect(onWarning).toHaveBeenCalledTimes(1);
    expect(onIdle).not.toHaveBeenCalled();
    expect(result.current.isWarning).toBe(true);
  });

  it("fires onActive once after activity resumes from idle", () => {
    const onIdle = vi.fn();
    const onActive = vi.fn();
    renderHook(() => useSessionMonitor({ idleMinutes: 1, onIdle, onActive }));

    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(onIdle).toHaveBeenCalledTimes(1);

    act(() => {
      window.dispatchEvent(new Event("keydown"));
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(onActive).toHaveBeenCalledTimes(1);
  });

  it("reset() manually marks activity without needing a DOM event", () => {
    const onIdle = vi.fn();
    const { result } = renderHook(() => useSessionMonitor({ idleMinutes: 1, onIdle }));

    act(() => {
      vi.advanceTimersByTime(50_000);
    });
    act(() => result.current.reset());
    act(() => {
      vi.advanceTimersByTime(50_000);
    });

    expect(onIdle).not.toHaveBeenCalled();
  });

  it("stops ticking after unmount", () => {
    const onIdle = vi.fn();
    const { unmount } = renderHook(() => useSessionMonitor({ idleMinutes: 1, onIdle }));

    unmount();
    act(() => {
      vi.advanceTimersByTime(120_000);
    });

    expect(onIdle).not.toHaveBeenCalled();
  });

  it("still goes idle while the caller re-renders faster than the tick with new callbacks", () => {
    const onIdle = vi.fn();
    const { rerender } = renderHook(() =>
      useSessionMonitor({ idleMinutes: 1, onIdle: () => onIdle() }),
    );

    for (let elapsed = 0; elapsed < 61_000; elapsed += 500) {
      act(() => {
        vi.advanceTimersByTime(500);
      });
      rerender();
    }

    expect(onIdle).toHaveBeenCalledTimes(1);
  });

  it("calls the latest onIdle passed in", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(({ onIdle }) => useSessionMonitor({ idleMinutes: 1, onIdle }), {
      initialProps: { onIdle: first },
    });

    rerender({ onIdle: second });
    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});
