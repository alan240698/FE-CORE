import { describe, it, expect, vi } from "vitest";
import { broadcastSessionEvent, subscribeToSessionEvents } from "./sessionBroadcast";
import { SESSION_BROADCAST_CHANNEL } from "./sessionContract";

// No fixed sleeps: positive cases wait for delivery; negative cases wait for a later
// sentinel message (one channel delivers in order), so they can't pass or fail on timing.
describe("session broadcast", () => {
  it("delivers a sign-out to other subscribers", async () => {
    const onEvent = vi.fn();
    const unsubscribe = subscribeToSessionEvents(onEvent);

    broadcastSessionEvent("signedOut");

    await vi.waitFor(() => expect(onEvent).toHaveBeenCalledWith("signedOut"));
    unsubscribe();
  });

  it("ignores anything that isn't a known event name", async () => {
    const onEvent = vi.fn();
    const unsubscribe = subscribeToSessionEvents(onEvent);

    const stranger = new BroadcastChannel(SESSION_BROADCAST_CHANNEL);
    stranger.postMessage({ type: "signedOut", token: "x" });
    stranger.postMessage("deleteEverything");
    stranger.postMessage("signedOut"); // sentinel, delivered after the two above

    await vi.waitFor(() => expect(onEvent).toHaveBeenCalled());
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent).toHaveBeenCalledWith("signedOut");
    stranger.close();
    unsubscribe();
  });

  it("stops delivering after unsubscribe", async () => {
    const unsubscribed = vi.fn();
    const sentinel = vi.fn();
    subscribeToSessionEvents(unsubscribed)();
    const unsubscribeSentinel = subscribeToSessionEvents(sentinel);

    broadcastSessionEvent("signedOut");

    await vi.waitFor(() => expect(sentinel).toHaveBeenCalled());
    expect(unsubscribed).not.toHaveBeenCalled();
    unsubscribeSentinel();
  });
});
