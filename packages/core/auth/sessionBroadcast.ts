import { SESSION_BROADCAST_CHANNEL } from "./sessionContract";

/**
 * Cross-tab sign-out: each tab holds its own access token, so logout must reach every
 * tab (OWASP Session Management). Only fixed event names travel, never tokens or user
 * data; anything else is ignored.
 */
export const SESSION_EVENTS = ["signedOut"] as const;

export type SessionEvent = (typeof SESSION_EVENTS)[number];

function isSessionEvent(value: unknown): value is SessionEvent {
  return typeof value === "string" && (SESSION_EVENTS as readonly string[]).includes(value);
}

function openChannel(): BroadcastChannel | null {
  return typeof BroadcastChannel === "undefined"
    ? null
    : new BroadcastChannel(SESSION_BROADCAST_CHANNEL);
}

/** Notifies other tabs/zones of this origin. No-op without BroadcastChannel. */
export function broadcastSessionEvent(event: SessionEvent): void {
  const channel = openChannel();
  if (!channel) return;
  channel.postMessage(event);
  channel.close();
}

/** Subscribes to session events from other tabs; returns the unsubscribe function. */
export function subscribeToSessionEvents(onEvent: (event: SessionEvent) => void): () => void {
  const channel = openChannel();
  if (!channel) return () => {};

  channel.onmessage = (message: MessageEvent<unknown>) => {
    if (isSessionEvent(message.data)) onEvent(message.data);
  };
  return () => channel.close();
}
