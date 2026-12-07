"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type WebSocketReadyState = "connecting" | "open" | "closing" | "closed";

export interface UseWebSocketOptions {
  /** `null` - don't connect yet (e.g. waiting for an auth token to be ready). */
  url: string | null;
  onMessage?: (event: MessageEvent) => void;
  onOpen?: () => void;
  onClose?: (event: CloseEvent) => void;
  onError?: (event: Event) => void;
  /** Auto-reconnect on an unclean close (server restart, network drop) - never on a
   * clean one (`close(1000)`, this hook's own `close()` or the server's own normal
   * shutdown). Default `true`. */
  shouldReconnect?: boolean;
  /** Base delay for exponential backoff - doubles every attempt, capped at
   * `maxReconnectDelayMs`. Default `1000`. */
  reconnectDelayMs?: number;
  maxReconnectDelayMs?: number;
  /** Stop retrying after this many consecutive failed attempts. Default `10`. */
  maxReconnectAttempts?: number;
}

export interface UseWebSocketResult {
  readyState: WebSocketReadyState;
  /** No-ops (silently) while not `open` - the same safety a real socket's own
   * `bufferedAmount`/`readyState` check would require the caller to do manually. */
  send: (data: Parameters<WebSocket["send"]>[0]) => void;
  /** A clean, caller-initiated close - never triggers a reconnect. */
  close: () => void;
}

const DEFAULT_RECONNECT_DELAY_MS = 1000;
const DEFAULT_MAX_RECONNECT_DELAY_MS = 30_000;
const DEFAULT_MAX_RECONNECT_ATTEMPTS = 10;

/**
 * A raw `WebSocket` connection with exponential-backoff auto-reconnect - the generic,
 * protocol-agnostic half of "real-time" (a plain WS endpoint: a status stream, a
 * simple broadcast). Deliberately does NOT implement Laravel Echo/Pusher's
 * private-channel subscription handshake (a signed `POST /broadcasting/auth` request,
 * its own message framing) - the real backend's actual real-time setup (Laravel
 * Reverb, 2 private per-user channels, `routes/channels.php`, verified by reading that
 * repo directly) needs that specific protocol, which means `laravel-echo` + `pusher-js`
 * (or Reverb's own client), not a hand-rolled reimplementation of a security-relevant
 * auth handshake (`.claude/rules/general.md` #11). Adding those is a deliberate
 * follow-up decision for whoever wires up the first real private-channel consumer.
 *
 * Caller-supplied callbacks (`onMessage`/`onOpen`/`onClose`/`onError`) are read through
 * a ref, not the connect effect's own dependency array - a fresh inline callback on
 * every render (the common case) never tears down and reopens the socket.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: a page needs a plain public
 * real-time stream, or the private-Reverb-channel follow-up above lands.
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
    socketRef.current?.close(1000);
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

    closedByCallerRef.current = false;

    function connect() {
      const socket = new WebSocket(url as string);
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

        const delay = Math.min(reconnectDelayMs * 2 ** attemptRef.current, maxReconnectDelayMs);
        attemptRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      closedByCallerRef.current = true;
      clearTimeout(reconnectTimerRef.current);
      socketRef.current?.close(1000);
    };
  }, [url, shouldReconnect, reconnectDelayMs, maxReconnectDelayMs, maxReconnectAttempts]);

  return { readyState, send, close };
}
