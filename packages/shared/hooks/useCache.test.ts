import { describe, it, expect, afterEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCache, clearCache } from "./useCache";

afterEach(() => {
  clearCache();
  vi.useRealTimers();
});

describe("useCache", () => {
  it("starts undefined for a key that was never set", () => {
    const { result } = renderHook(() => useCache<string>("missing-key"));

    expect(result.current[0]).toBeUndefined();
  });

  it("stores and reads back a value", () => {
    const { result } = renderHook(() => useCache<number>("count"));

    act(() => result.current[1](42));

    expect(result.current[0]).toBe(42);
  });

  it("shares one entry across every instance reading the same key", () => {
    const a = renderHook(() => useCache<string>("shared"));
    const b = renderHook(() => useCache<string>("shared"));

    act(() => a.result.current[1]("hello"));

    expect(b.result.current[0]).toBe("hello");
  });

  it("expires a value exactly at its TTL, without needing a re-render", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCache<string>("ttl-key"));

    act(() => result.current[1]("soon-gone", 1000));
    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(result.current[0]).toBe("soon-gone");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current[0]).toBeUndefined();
  });

  it("restarts the TTL when the key is written again", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCache<string>("rewritten"));

    act(() => result.current[1]("first", 1000));
    act(() => {
      vi.advanceTimersByTime(800);
    });
    act(() => result.current[1]("second"));
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(result.current[0]).toBe("second");
  });

  it("keeps a TTL longer than setTimeout's limit instead of expiring it at once", () => {
    vi.useFakeTimers();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    const { result, rerender } = renderHook(() => useCache<string>("long-lived"));

    act(() => result.current[1]("kept", thirtyDays));
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current[0]).toBe("kept");

    // Past the TTL, the next read evicts it.
    act(() => {
      vi.advanceTimersByTime(thirtyDays);
    });
    rerender();
    expect(result.current[0]).toBeUndefined();
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])("rejects a ttlMs of %s", (ttl) => {
    const { result } = renderHook(() => useCache<string>("bad-ttl"));

    expect(() => result.current[1]("x", ttl)).toThrow(RangeError);
    expect(result.current[0]).toBeUndefined();
  });

  it("cancels a pending expiry when the key is cleared", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCache<string>("cleared"));

    act(() => result.current[1]("a", 1000));
    act(() => result.current[2]());
    act(() => result.current[1]("b"));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(result.current[0]).toBe("b");
  });

  it("clear() on one key does not affect other keys", () => {
    const a = renderHook(() => useCache<string>("keep"));
    const b = renderHook(() => useCache<string>("drop"));

    act(() => {
      a.result.current[1]("a");
      b.result.current[1]("b");
    });

    act(() => b.result.current[2]());

    expect(a.result.current[0]).toBe("a");
    expect(b.result.current[0]).toBeUndefined();
  });

  it("clearCache() wipes every key", () => {
    const a = renderHook(() => useCache<string>("x"));
    const b = renderHook(() => useCache<string>("y"));

    act(() => {
      a.result.current[1]("1");
      b.result.current[1]("2");
    });

    act(() => clearCache());

    expect(a.result.current[0]).toBeUndefined();
    expect(b.result.current[0]).toBeUndefined();
  });
});
