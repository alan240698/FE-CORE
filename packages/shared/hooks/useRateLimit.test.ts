import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useRateLimit, parseRateLimitHeaders } from "./useRateLimit";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("parseRateLimitHeaders", () => {
  it("reads the real Laravel throttle-middleware header names", () => {
    const headers = new Headers({
      "X-RateLimit-Limit": "60",
      "X-RateLimit-Remaining": "59",
    });

    expect(parseRateLimitHeaders(headers)).toEqual({
      limit: 60,
      remaining: 59,
      retryAfterSeconds: null,
    });
  });

  it("reads Retry-After on a 429", () => {
    const headers = new Headers({ "Retry-After": "30" });

    expect(parseRateLimitHeaders(headers).retryAfterSeconds).toBe(30);
  });

  it("returns null for malformed values instead of 0 or NaN", () => {
    const headers = new Headers({
      "X-RateLimit-Limit": "",
      "X-RateLimit-Remaining": "abc",
      "Retry-After": "Wed, 21 Oct 2026 07:28:00 GMT",
    });

    expect(parseRateLimitHeaders(headers)).toEqual({
      limit: null,
      remaining: null,
      retryAfterSeconds: null,
    });
    expect(parseRateLimitHeaders(new Headers({ "Retry-After": "-5" })).retryAfterSeconds).toBe(
      null,
    );
    expect(parseRateLimitHeaders(new Headers({ "Retry-After": "1e3" })).retryAfterSeconds).toBe(
      null,
    );
  });

  it("returns null for every field when no rate-limit headers are present", () => {
    expect(parseRateLimitHeaders(new Headers())).toEqual({
      limit: null,
      remaining: null,
      retryAfterSeconds: null,
    });
  });
});

describe("useRateLimit", () => {
  it("starts with no info and no cooldown", () => {
    const { result } = renderHook(() => useRateLimit());

    expect(result.current.info).toEqual({ limit: null, remaining: null, retryAfterSeconds: null });
    expect(result.current.cooldownSeconds).toBe(0);
    expect(result.current.isLimited).toBe(false);
  });

  it("does not lock on remaining 0 alone, which has no expiry to unlock it", () => {
    const { result } = renderHook(() => useRateLimit());

    act(() => {
      result.current.report(
        new Headers({ "X-RateLimit-Limit": "60", "X-RateLimit-Remaining": "0" }),
      );
    });

    expect(result.current.info.remaining).toBe(0);
    expect(result.current.isLimited).toBe(false);
    expect(result.current.cooldownSeconds).toBe(0);
  });

  it("accepts a Response directly, reading its headers", () => {
    const { result } = renderHook(() => useRateLimit());
    const response = new Response(null, { headers: { "X-RateLimit-Remaining": "5" } });

    act(() => result.current.report(response));

    expect(result.current.info.remaining).toBe(5);
  });

  it("starts a ticking cooldown from Retry-After and counts down to 0", () => {
    const { result } = renderHook(() => useRateLimit());

    act(() => result.current.report(new Headers({ "Retry-After": "3" })));
    expect(result.current.cooldownSeconds).toBe(3);
    expect(result.current.isLimited).toBe(true);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.cooldownSeconds).toBe(2);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.cooldownSeconds).toBe(0);
    expect(result.current.isLimited).toBe(false);
  });

  it("a later report() with a longer Retry-After replaces the cooldown target", () => {
    const { result } = renderHook(() => useRateLimit());

    act(() => result.current.report(new Headers({ "Retry-After": "2" })));
    act(() => result.current.report(new Headers({ "Retry-After": "10" })));

    expect(result.current.cooldownSeconds).toBe(10);
  });
});
