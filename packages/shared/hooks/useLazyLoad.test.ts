import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useLazyLoad } from "./useLazyLoad";

/**
 * jsdom does not implement IntersectionObserver at all - this is a real, minimal,
 * controllable fake (not a loose stub): it records every observed element and lets a
 * test fire an intersection change on demand, the same "exercise the real wiring, not
 * just the initial read" approach as useBreakpoint.test.ts's own matchMedia mock.
 */
class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  callback: IntersectionObserverCallback;
  observed: Element[] = [];
  disconnected = false;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    FakeIntersectionObserver.instances.push(this);
  }

  observe(element: Element) {
    this.observed.push(element);
  }

  disconnect() {
    this.disconnected = true;
  }

  unobserve() {}

  fire(isIntersecting: boolean) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

beforeEach(() => {
  FakeIntersectionObserver.instances = [];
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useLazyLoad", () => {
  it("starts not visible and does not observe before a node is attached", () => {
    const { result } = renderHook(() => useLazyLoad());

    expect(result.current.isVisible).toBe(false);
    expect(FakeIntersectionObserver.instances).toHaveLength(0);
  });

  it("observes the node once the ref callback attaches it", () => {
    const { result } = renderHook(() => useLazyLoad());
    const element = document.createElement("div");

    act(() => result.current.ref(element));

    expect(FakeIntersectionObserver.instances).toHaveLength(1);
    expect(FakeIntersectionObserver.instances[0]?.observed).toEqual([element]);
  });

  it("reports isVisible once the element intersects", () => {
    const { result } = renderHook(() => useLazyLoad());
    const element = document.createElement("div");
    act(() => result.current.ref(element));

    act(() => FakeIntersectionObserver.instances[0]?.fire(true));

    expect(result.current.isVisible).toBe(true);
  });

  it("disconnects the observer once visible by default (once: true)", () => {
    const { result } = renderHook(() => useLazyLoad());
    const element = document.createElement("div");
    act(() => result.current.ref(element));

    act(() => FakeIntersectionObserver.instances[0]?.fire(true));

    expect(FakeIntersectionObserver.instances[0]?.disconnected).toBe(true);
  });

  it("keeps tracking both ways when once: false", () => {
    const { result } = renderHook(() => useLazyLoad({ once: false }));
    const element = document.createElement("div");
    act(() => result.current.ref(element));

    act(() => FakeIntersectionObserver.instances[0]?.fire(true));
    expect(result.current.isVisible).toBe(true);
    expect(FakeIntersectionObserver.instances[0]?.disconnected).toBe(false);

    act(() => FakeIntersectionObserver.instances[0]?.fire(false));
    expect(result.current.isVisible).toBe(false);
  });

  it("fails open (reports visible) when IntersectionObserver is unavailable", () => {
    vi.unstubAllGlobals();
    vi.stubGlobal("IntersectionObserver", undefined);

    const { result } = renderHook(() => useLazyLoad());
    const element = document.createElement("div");
    act(() => result.current.ref(element));

    expect(result.current.isVisible).toBe(true);
  });

  it("disconnects on unmount", () => {
    const { result, unmount } = renderHook(() => useLazyLoad());
    const element = document.createElement("div");
    act(() => result.current.ref(element));

    const observer = FakeIntersectionObserver.instances[0];
    unmount();

    expect(observer?.disconnected).toBe(true);
  });
});
