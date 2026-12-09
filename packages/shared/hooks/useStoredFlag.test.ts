import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useStoredFlag } from "./useStoredFlag";

afterEach(() => {
  vi.restoreAllMocks();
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

  it("reads any stored value other than the marker as false", () => {
    localStorage.setItem("test.garbage", "true");
    const { result } = renderHook(() => useStoredFlag("test.garbage"));

    expect(result.current[0]).toBe(false);
  });

  it("still toggles in memory when storage refuses the write", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const { result } = renderHook(() => useStoredFlag("test.blocked"));

    act(() => result.current[1](true));

    expect(result.current[0]).toBe(true);
  });

  it("picks up a change made in another tab", () => {
    const { result } = renderHook(() => useStoredFlag("test.cross-tab"));
    expect(result.current[0]).toBe(false);

    act(() => {
      localStorage.setItem("test.cross-tab", "1");
      window.dispatchEvent(new StorageEvent("storage", { key: "test.cross-tab" }));
    });

    expect(result.current[0]).toBe(true);
  });

  it("shares one storage listener across every instance", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");

    const a = renderHook(() => useStoredFlag("test.one"));
    const b = renderHook(() => useStoredFlag("test.two"));

    const storageAdds = () => add.mock.calls.filter(([type]) => type === "storage").length;
    const storageRemoves = () => remove.mock.calls.filter(([type]) => type === "storage").length;
    expect(storageAdds()).toBe(1);

    a.unmount();
    expect(storageRemoves()).toBe(0);
    b.unmount();
    expect(storageRemoves()).toBe(1);
  });
});
