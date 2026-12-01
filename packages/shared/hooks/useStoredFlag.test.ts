import { describe, it, expect, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useStoredFlag } from "./useStoredFlag";

afterEach(() => {
  localStorage.clear();
});

describe("useStoredFlag", () => {
  it("starts false when nothing is stored for the key", () => {
    const { result } = renderHook(() => useStoredFlag("test.flag"));
    expect(result.current[0]).toBe(false);
  });

  it("setting it true persists to localStorage and updates the returned value", () => {
    const { result } = renderHook(() => useStoredFlag("test.flag"));

    act(() => result.current[1](true));

    expect(result.current[0]).toBe(true);
    expect(localStorage.getItem("test.flag")).toBe("1");
  });

  it("setting it false removes the key from localStorage", () => {
    const { result } = renderHook(() => useStoredFlag("test.flag"));
    act(() => result.current[1](true));

    act(() => result.current[1](false));

    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem("test.flag")).toBeNull();
  });

  it("two instances of the hook on the same key stay in sync", () => {
    const a = renderHook(() => useStoredFlag("test.shared"));
    const b = renderHook(() => useStoredFlag("test.shared"));

    act(() => a.result.current[1](true));

    expect(a.result.current[0]).toBe(true);
    expect(b.result.current[0]).toBe(true);
  });

  it("different keys are independent", () => {
    const a = renderHook(() => useStoredFlag("test.a"));
    const b = renderHook(() => useStoredFlag("test.b"));

    act(() => a.result.current[1](true));

    expect(a.result.current[0]).toBe(true);
    expect(b.result.current[0]).toBe(false);
  });
});
