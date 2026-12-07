import { describe, it, expect, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useCache, clearCache } from "./useCache";

afterEach(() => {
  clearCache();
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

  it("expires a value after its TTL", async () => {
    const { result, rerender } = renderHook(() => useCache<string>("ttl-key"));

    act(() => result.current[1]("soon-gone", 1));
    expect(result.current[0]).toBe("soon-gone");

    await new Promise((resolve) => setTimeout(resolve, 10));
    // useSyncExternalStore re-reads its snapshot on every render, so any re-render
    // (not just one caused by this specific key changing) is enough to notice the
    // entry has expired and self-evict it.
    act(() => rerender());

    expect(result.current[0]).toBeUndefined();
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
