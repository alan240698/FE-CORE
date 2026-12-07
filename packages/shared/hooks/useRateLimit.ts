"use client";

import { useCallback, useEffect, useState } from "react";

export interface RateLimitInfo {
  limit: number | null;
  remaining: number | null;
  retryAfterSeconds: number | null;
}

/**
 * Reads Laravel's own throttle-middleware response headers
 * (`X-RateLimit-Limit`/`X-RateLimit-Remaining`/`Retry-After`) - the REAL headers the
 * backend's throttle middleware (`ThrottleRequestsWithRedis`, aliased `throttle.atomic`
 * - see `app/Modules/ApiGateway/Providers/ApiGatewayServiceProvider.php`) already
 * emits on every request, confirmed by reading that backend repo directly (not the
 * newer, still-Internet-Draft `RateLimit`/`RateLimit-Policy` header names - this repo's
 * backend does not use those).
 */
export function parseRateLimitHeaders(headers: Headers): RateLimitInfo {
  const limit = headers.get("x-ratelimit-limit");
  const remaining = headers.get("x-ratelimit-remaining");
  const retryAfter = headers.get("retry-after");

  return {
    limit: limit !== null ? Number(limit) : null,
    remaining: remaining !== null ? Number(remaining) : null,
    retryAfterSeconds: retryAfter !== null ? Number(retryAfter) : null,
  };
}

export interface UseRateLimitResult {
  info: RateLimitInfo;
  /** Seconds left in an active cooldown, ticking down to 0 once per second; `0` when
   * there is none. */
  cooldownSeconds: number;
  isLimited: boolean;
  /** Feed a fetch `Response` (or its `Headers`) in after every relevant call - this
   * hook never calls `fetch` itself (see
   * `.claude/rules/components-and-hooks.md` Hooks #5), it only reads headers the
   * caller's own request already produced. */
  report: (input: Headers | Response) => void;
}

/**
 * A UX hint for the backend's REAL rate limiting, never the limiting mechanism itself
 * - the server (Redis-backed throttle middleware) is the only real enforcement point;
 * this hook can only read what it already decided and surface a cooldown/"you're
 * limited" state so the UI can, say, disable a submit button early. Never build this
 * as if it replaces server-side throttling.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks; this one specifically was verified against the real backend repo
 * (archetype-intranet-new) before being built, not guessed. TRIGGER to wire up a real
 * consumer: a form/action that can realistically hit a throttled endpoint (a login-
 * adjacent action, a bulk action) wants to show a cooldown instead of a raw 429 error.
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
    const headers = input instanceof Response ? input.headers : input;
    const parsed = parseRateLimitHeaders(headers);

    setInfo(parsed);

    if (parsed.retryAfterSeconds !== null && parsed.retryAfterSeconds > 0) {
      setCooldownUntil(Date.now() + parsed.retryAfterSeconds * 1000);
    }
  }, []);

  useEffect(() => {
    if (cooldownUntil === null) {
      setCooldownSeconds(0);
      return;
    }

    const tick = () => {
      const remainingSeconds = Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000));
      setCooldownSeconds(remainingSeconds);
      if (remainingSeconds <= 0) setCooldownUntil(null);
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [cooldownUntil]);

  const isLimited = cooldownSeconds > 0 || info.remaining === 0;

  return { info, cooldownSeconds, isLimited, report };
}
