"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type WebSocketReadyState = "connecting" | "open" | "closing" | "closed";

export interface UseWebSocketOptions {
  /** `null` - don't connect yet (e.g. waiting for an auth token). Must be `wss:` when the
   * page is HTTPS (`ws:` only for local development). Never put a long-lived token in it:
   * URLs end up in server logs - use a short-lived, single-use ticket. */
  url: string | null;
  onMessage?: (event: MessageEvent) => void;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (event: Event) => void;
  /** Reconnect after an unclean close (server restart, network drop), never after a clean
   * one. Default `true`. */
  shouldReconnect?: boolean;
  /** Base backoff delay; doubles per attempt (with jitter), capped at
   * `maxReconnectDelayMs`. Default `1000`. */
  reconnectDelayMs?: number;
  maxReconnectDelayMs?: number;
  /** Stop after this many consecutive failed attempts. Default `10`. */
  maxReconnectAttempts?: number;
}

export interface UseWebSocketResult {
  readyState: WebSocketReadyState;
  /** Silently ignored while not `open`. */
  send: (data: Parameters<WebSocket["send"]>[0]) => void;
  /** A clean, caller-initiated close - never triggers a reconnect. */
  close: () => void;
}

const DEFAULT_RECONNECT_DELAY_MS = 1000;
const DEFAULT_MAX_RECONNECT_DELAY_MS = 30_000;
const DEFAULT_MAX_RECONNECT_ATTEMPTS = 10;
/** Normal closure (RFC 6455). */
const NORMAL_CLOSURE = 1000;

/**
 * Whether `url` may be opened from this page: `wss:`, or `ws:` only when the page itself
 * isn't HTTPS (local development). Anything else would send data unencrypted or be
 * blocked as mixed content.
 */
export function isAllowedWebSocketUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol === "wss:") return true;
  return parsed.protocol === "ws:" && window.location.protocol !== "https:";
}

/** Backoff with "equal jitter": between half and all of the exponential delay, so
 * clients dropped together by a server restart don't all reconnect at the same moment. */
function reconnectDelay(attempt: number, baseMs: number, maxMs: number): number {
  const exponential = Math.min(baseMs * 2 ** attempt, maxMs);
  return exponential / 2 + Math.random() * (exponential / 2);
}

/**
 * A plain `WebSocket` with backoff auto-reconnect, for a simple real-time stream. Not a
 * Laravel Echo/Reverb client: private channels need that library's signed auth handshake,
 * not a hand-rolled one. The connection must also be allowed by the CSP `connect-src`
 * (`createAppProxy()` in @archetype/core/proxy).
 *
 * Callbacks are read through a ref, so a new inline callback each render never reopens
 * the socket.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useWebSocket({
  url,
  onMessage,
  onOpen,
  onClose,
  onError,
  shouldReconnect = true,
  reconnectDelayMs = DEFAULT_RECONNECT_DELAY_MS,
  maxReconnectDelayMs = DEFAULT_MAX_RECONNECT_DELAY_MS,
  maxReconnectAttempts = DEFAULT_MAX_RECONNECT_ATTEMPTS,
}: UseWebSocketOptions): UseWebSocketResult {
  const [readyState, setReadyState] = useState<WebSocketReadyState>("closed");

  const socketRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const attemptRef = useRef(0);
  const closedByCallerRef = useRef(false);

  const callbacksRef = useRef({ onMessage, onOpen, onClose, onError });
  callbacksRef.current = { onMessage, onOpen, onClose, onError };

  const close = useCallback(() => {
    closedByCallerRef.current = true;
    clearTimeout(reconnectTimerRef.current);
    socketRef.current?.close(NORMAL_CLOSURE);
  }, []);

  const send = useCallback((data: Parameters<WebSocket["send"]>[0]) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(data);
    }
  }, []);

  useEffect(() => {
    if (!url) {
      setReadyState("closed");
      return;
    }
    if (!isAllowedWebSocketUrl(url)) {
      console.error("useWebSocket: refusing a non-wss URL on an HTTPS page (or an invalid URL).");
      setReadyState("closed");
      return;
    }

    closedByCallerRef.current = false;
    attemptRef.current = 0;
    const target = url;

    function connect() {
      const socket = new WebSocket(target);
      socketRef.current = socket;
      setReadyState("connecting");

      socket.onopen = () => {
        attemptRef.current = 0;
        setReadyState("open");
        callbacksRef.current.onOpen?.();
      };

      socket.onmessage = (event) => callbacksRef.current.onMessage?.(event);

      socket.onerror = (event) => callbacksRef.current.onError?.(event);

      socket.onclose = (event) => {
        setReadyState("closed");
        callbacksRef.current.onClose?.(event);

        const shouldRetry =
          shouldReconnect &&
          !closedByCallerRef.current &&
          !event.wasClean &&
          attemptRef.current < maxReconnectAttempts;
        if (!shouldRetry) return;

        const delay = reconnectDelay(attemptRef.current, reconnectDelayMs, maxReconnectDelayMs);
        attemptRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      closedByCallerRef.current = true;
      clearTimeout(reconnectTimerRef.current);
      socketRef.current?.close(NORMAL_CLOSURE);
    };
  }, [url, shouldReconnect, reconnectDelayMs, maxReconnectDelayMs, maxReconnectAttempts]);

  return { readyState, send, close };
}
