import { describe, it, expect, vi, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { TURNSTILE_ORIGIN, useCaptcha } from "./useCaptcha";

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: string;
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
}

function stubTurnstile() {
  const render = vi.fn<(container: HTMLElement, options: TurnstileRenderOptions) => string>(
    () => "widget-1",
  );
  const reset = vi.fn();
  const remove = vi.fn();

  // A preset window.turnstile makes loadTurnstileScript() resolve without DOM/network.
  vi.stubGlobal("turnstile", { render, reset, remove });

  return { render, reset, remove };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useCaptcha", () => {
  it("does not render anything before a container is attached", () => {
    const { render } = stubTurnstile();
    renderHook(() => useCaptcha({ siteKey: "site-key" }));

    expect(render).not.toHaveBeenCalled();
  });

  it("renders the widget once the container ref attaches", async () => {
    const { render } = stubTurnstile();
    const { result } = renderHook(() => useCaptcha({ siteKey: "site-key" }));
    const container = document.createElement("div");

    await act(async () => {
      result.current.ref(container);
    });

    expect(render).toHaveBeenCalledWith(
      container,
      expect.objectContaining({ sitekey: "site-key", theme: "auto" }),
    );
    expect(result.current.isReady).toBe(true);
  });

  it("captures the token from Turnstile's own callback", async () => {
    const { render } = stubTurnstile();
    const { result } = renderHook(() => useCaptcha({ siteKey: "site-key" }));

    await act(async () => {
      result.current.ref(document.createElement("div"));
    });

    const options = render.mock.calls[0]![1]!;
    act(() => options.callback!("real-token"));

    expect(result.current.token).toBe("real-token");
  });

  it("clears the token on the expired callback", async () => {
    const { render } = stubTurnstile();
    const { result } = renderHook(() => useCaptcha({ siteKey: "site-key" }));

    await act(async () => {
      result.current.ref(document.createElement("div"));
    });

    const options = render.mock.calls[0]![1]!;
    act(() => options.callback!("real-token"));
    expect(result.current.token).toBe("real-token");

    act(() => options["expired-callback"]!());
    expect(result.current.token).toBeNull();
  });

  it("reset() clears the token and asks Turnstile for a fresh one", async () => {
    const { render, reset } = stubTurnstile();
    const { result } = renderHook(() => useCaptcha({ siteKey: "site-key" }));

    await act(async () => {
      result.current.ref(document.createElement("div"));
    });

    const options = render.mock.calls[0]![1]!;
    act(() => options.callback!("real-token"));

    act(() => result.current.reset());

    expect(result.current.token).toBeNull();
    expect(reset).toHaveBeenCalledWith("widget-1");
  });

  it("removes the widget on unmount", async () => {
    const { render, remove } = stubTurnstile();
    const { result, unmount } = renderHook(() => useCaptcha({ siteKey: "site-key" }));

    await act(async () => {
      result.current.ref(document.createElement("div"));
    });
    void render;

    unmount();

    expect(remove).toHaveBeenCalledWith("widget-1");
  });

  it("loads Turnstile in explicit-render mode, and reports + recovers from a failed load", async () => {
    const turnstileScripts = () =>
      Array.from(document.head.querySelectorAll("script")).filter((el) =>
        el.src.startsWith(TURNSTILE_ORIGIN),
      );
    const first = renderHook(() => useCaptcha({ siteKey: "site-key" }));
    act(() => first.result.current.ref(document.createElement("div")));

    const [script] = turnstileScripts();
    expect(script?.src).toContain("render=explicit");

    await act(async () => {
      script?.dispatchEvent(new Event("error"));
    });
    expect(first.result.current.failed).toBe(true);
    expect(turnstileScripts()).toHaveLength(0);

    // A later mount tries again instead of reusing the failed load.
    first.unmount();
    const second = renderHook(() => useCaptcha({ siteKey: "site-key" }));
    act(() => second.result.current.ref(document.createElement("div")));
    expect(turnstileScripts()).toHaveLength(1);
    turnstileScripts().forEach((el) => el.remove());
  });
});
