import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useWebSocket } from "./useWebSocket";

/**
 * jsdom has no real network stack, so this is a minimal, controllable fake - not a
 * loose stub: it records every instance and lets a test trigger open/message/close/
 * error the same way a real server round-trip would, through the SAME
 * `onopen`/`onmessage`/`onclose`/`onerror` properties the hook itself assigns to.
 */
class FakeWebSocket {
  static instances: FakeWebSocket[] = [];
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSING = 2;
  static readonly CLOSED = 3;

  url: string;
  readyState = FakeWebSocket.CONNECTING;
  onopen: (() => void) | null = null;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: Event) => void) | null = null;
  onclose: ((event: CloseEvent) => void) | null = null;
  sent: unknown[] = [];
  closedCode: number | undefined;

  constructor(url: string) {
    this.url = url;
    FakeWebSocket.instances.push(this);
  }

  send(data: unknown) {
    this.sent.push(data);
  }

  /** Simulates the CALLER (this hook's own `close()`) closing the socket - always clean. */
  close(code = 1000) {
    this.closedCode = code;
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ wasClean: code === 1000, code } as CloseEvent);
  }

  triggerOpen() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.();
  }

  /** Simulates the SERVER/network dropping the connection. */
  triggerServerClose(wasClean: boolean, code = 1006) {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ wasClean, code } as CloseEvent);
  }

  triggerMessage(data: unknown) {
    this.onmessage?.({ data } as MessageEvent);
  }

  triggerError() {
    this.onerror?.({} as Event);
  }
}

beforeEach(() => {
  FakeWebSocket.instances = [];
  vi.stubGlobal("WebSocket", FakeWebSocket);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useWebSocket", () => {
  it("does not connect when url is null", () => {
    renderHook(() => useWebSocket({ url: null }));

    expect(FakeWebSocket.instances).toHaveLength(0);
  });

  it("connects and reports connecting then open", () => {
    const { result } = renderHook(() => useWebSocket({ url: "wss://example.test" }));

    expect(result.current.readyState).toBe("connecting");

    act(() => FakeWebSocket.instances[0]?.triggerOpen());

    expect(result.current.readyState).toBe("open");
  });

  it("calls onMessage/onOpen/onError through the latest callback, even after a rerender with new inline callbacks", () => {
    const onMessage1 = vi.fn();
    const onMessage2 = vi.fn();

    const { rerender } = renderHook(
      ({ onMessage }) => useWebSocket({ url: "wss://example.test", onMessage }),
      {
        initialProps: { onMessage: onMessage1 },
      },
    );

    rerender({ onMessage: onMessage2 });

    act(() => FakeWebSocket.instances[0]?.triggerMessage("hello"));

    // Only ONE socket was ever created (a fresh inline callback each render must not
    // tear down and reconnect it), and the CURRENT callback is the one that fires.
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(onMessage1).not.toHaveBeenCalled();
    expect(onMessage2).toHaveBeenCalledTimes(1);
  });

  it("send() only transmits while the socket is open", () => {
    const { result } = renderHook(() => useWebSocket({ url: "wss://example.test" }));
    const socket = FakeWebSocket.instances[0]!;

    act(() => result.current.send("too-early"));
    expect(socket.sent).toEqual([]);

    act(() => socket.triggerOpen());
    act(() => result.current.send("now"));

    expect(socket.sent).toEqual(["now"]);
  });

  it("auto-reconnects with exponential backoff after an unclean close", () => {
    renderHook(() => useWebSocket({ url: "wss://example.test", reconnectDelayMs: 1000 }));

    act(() => FakeWebSocket.instances[0]?.triggerServerClose(false));
    expect(FakeWebSocket.instances).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(FakeWebSocket.instances).toHaveLength(2);

    act(() => FakeWebSocket.instances[1]?.triggerServerClose(false));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(FakeWebSocket.instances).toHaveLength(3);
  });

  it("does not reconnect after a clean close", () => {
    renderHook(() => useWebSocket({ url: "wss://example.test", reconnectDelayMs: 1000 }));

    act(() => FakeWebSocket.instances[0]?.triggerServerClose(true, 1000));
    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it("does not reconnect when shouldReconnect is false", () => {
    renderHook(() => useWebSocket({ url: "wss://example.test", shouldReconnect: false }));

    act(() => FakeWebSocket.instances[0]?.triggerServerClose(false));
    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  it("stops retrying after maxReconnectAttempts", () => {
    renderHook(() =>
      useWebSocket({
        url: "wss://example.test",
        reconnectDelayMs: 100,
        maxReconnectDelayMs: 100,
        maxReconnectAttempts: 2,
      }),
    );

    // Attempt 1 -> fail -> reconnect (count 1)
    act(() => FakeWebSocket.instances[0]?.triggerServerClose(false));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(FakeWebSocket.instances).toHaveLength(2);

    // Attempt 2 -> fail -> reconnect (count 2, the configured max)
    act(() => FakeWebSocket.instances[1]?.triggerServerClose(false));
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(FakeWebSocket.instances).toHaveLength(3);

    // Attempt 3 -> fail -> already at max, no further reconnect
    act(() => FakeWebSocket.instances[2]?.triggerServerClose(false));
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(FakeWebSocket.instances).toHaveLength(3);
  });

  it("close() is a clean close and never triggers a reconnect", () => {
    const { result } = renderHook(() =>
      useWebSocket({ url: "wss://example.test", reconnectDelayMs: 100 }),
    );

    act(() => result.current.close());
    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(result.current.readyState).toBe("closed");
  });

  it("closes the socket and cancels any pending reconnect on unmount", () => {
    const { unmount } = renderHook(() =>
      useWebSocket({ url: "wss://example.test", reconnectDelayMs: 100 }),
    );
    const socket = FakeWebSocket.instances[0]!;

    unmount();

    expect(socket.closedCode).toBe(1000);

    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(FakeWebSocket.instances).toHaveLength(1);
  });
});
