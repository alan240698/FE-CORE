"use client";

import { useCallback, useEffect, useState } from "react";

const MS_PER_SECOND = 1000;

/** A non-negative integer header value, or `null` when absent or malformed. */
function parseCount(value: string | null): number | null {
  if (value === null) return null;
  const trimmed = value.trim();
  // `Number("")` is 0 and `Number("1e3")` is 1000: accept digits only.
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
  retryAfterSeconds: number | null;
}

/**
 * Reads Laravel throttle headers (`X-RateLimit-Limit`, `X-RateLimit-Remaining`,
 * `Retry-After`), not the draft `RateLimit`/`RateLimit-Policy` ones the backend doesn't send.
 * Malformed values become `null`, including an HTTP-date `Retry-After` (Laravel sends
 * seconds).
 */
export function parseRateLimitHeaders(headers: Headers): RateLimitInfo {
  return {
    limit: parseCount(headers.get("x-ratelimit-limit")),
    remaining: parseCount(headers.get("x-ratelimit-remaining")),
    retryAfterSeconds: parseCount(headers.get("retry-after")),
  };
}

export interface UseRateLimitResult {
  info: RateLimitInfo;
  /** Seconds left in the cooldown, ticking each second; `0` when none. */
  cooldownSeconds: number;
  /** `true` during a `Retry-After` cooldown. `info.remaining === 0` alone doesn't count:
   * Laravel only sends `Retry-After` on the 429, so the UI would stay locked with no
   * request left to unlock it. */
  isLimited: boolean;
  /** Pass each relevant fetch `Response` (or its `Headers`) here. */
  report: (input: Headers | Response) => void;
}

/**
 * Surfaces the server's rate limit as UI state (e.g. disable submit during a cooldown).
 * A UX hint only: the server is the sole enforcement point.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useRateLimit(): UseRateLimitResult {
  const [info, setInfo] = useState<RateLimitInfo>({
    limit: null,
    remaining: null,
    retryAfterSeconds: null,
  });
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const report = useCallback((input: Headers | Response) => {
    const headers = input instanceof Headers ? input : input.headers;
    const parsed = parseRateLimitHeaders(headers);

    setInfo(parsed);

    if (parsed.retryAfterSeconds !== null && parsed.retryAfterSeconds > 0) {
      setCooldownUntil(Date.now() + parsed.retryAfterSeconds * MS_PER_SECOND);
    }
  }, []);

  useEffect(() => {
    if (cooldownUntil === null) {
      setCooldownSeconds(0);
      return;
    }

    const tick = () => {
      const remainingSeconds = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / MS_PER_SECOND));
      setCooldownSeconds(remainingSeconds);
      if (remainingSeconds <= 0) setCooldownUntil(null);
    };

    tick();
    const timer = setInterval(tick, MS_PER_SECOND);
    return () => clearInterval(timer);
  }, [cooldownUntil]);

  const isLimited = cooldownSeconds > 0;

  return { info, cooldownSeconds, isLimited, report };
}
