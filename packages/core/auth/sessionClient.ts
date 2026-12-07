import {
  SESSION_API_BASE,
  SESSION_CSRF_HEADER,
  SESSION_CSRF_VALUE,
  SESSION_LOCK_NAME,
  SessionPayloadSchema,
} from "./sessionContract";
import type { SessionAction, SessionPayload } from "./sessionContract";

/** Upper bound for one session round trip (browser -> session route -> Laravel and back)
 * - a hung backend must not leave the app stuck on `sessionStatus: "unknown"`. */
export const SESSION_REQUEST_TIMEOUT_MS = 15_000;

/** The headers every session-route request carries (the CSRF header - see
 * `sessionContract.ts`). */
export const SESSION_REQUEST_HEADERS: Readonly<Record<string, string>> = {
  [SESSION_CSRF_HEADER]: SESSION_CSRF_VALUE,
};

/**
 * Absolute same-origin URL of one session action. Relative in a non-browser context
 * (never actually called there - every caller runs client-side), absolute in the
 * browser so it works identically from any zone and any `basePath` (it-ticket's
 * `/it-ticket` basePath must NOT be prepended - the handlers live at the origin's root).
 */
export function sessionActionUrl(action: SessionAction): string {
  const path = `${SESSION_API_BASE}/${action}`;
  return typeof window === "undefined" ? path : new URL(path, window.location.origin).toString();
}

/**
 * Runs `task` while holding the cross-tab/cross-zone session lock (Web Locks API). The
 * refresh token is single-use and rotates on every refresh; without this, 2 tabs (or a
 * shell tab + an it-ticket tab) refreshing at the same moment would send the same
 * cookie twice and the second would be rejected, logging that tab out. Serialized,
 * the second request simply carries the cookie the first one just rotated in. The
 * browser releases the lock by itself if its holder's page goes away.
 *
 * Falls back to running unlocked where the API is missing (it's "Baseline: widely
 * available", but a test env or an old embedded browser may lack it) - the server-side
 * grace period requested in backend ticket IAM/001 is the backstop there.
 */
export async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    // `await`: the DOM typings model request() with an async callback as
    // Promise<Promise<T>>; at runtime it resolves to T, which `await` also expresses.
    return await navigator.locks.request(SESSION_LOCK_NAME, task);
  }
  return task();
}

async function requestRefresh(): Promise<SessionPayload | null> {
  try {
    const response = await fetch(sessionActionUrl("refresh"), {
      method: "POST",
      credentials: "same-origin",
      headers: SESSION_REQUEST_HEADERS,
      cache: "no-store",
      signal: AbortSignal.timeout(SESSION_REQUEST_TIMEOUT_MS),
    });

    // 401 = no session (no cookie, or it expired/was revoked) - an expected outcome.
    if (!response.ok) return null;

    const parsed = SessionPayloadSchema.safeParse(await response.json());
    if (!parsed.success) {
      console.error("refreshSession response failed validation:", parsed.error);
      return null;
    }
    return parsed.data;
  } catch (err) {
    console.error("refreshSession failed:", err);
    return null;
  }
}

let inflight: Promise<SessionPayload | null> | null = null;

/**
 * Asks the session route for a fresh access token using the HttpOnly refresh cookie.
 * Resolves to the new session, or `null` when there is none (or it can't be reached).
 * Never throws.
 *
 * The ONE refresh entry point for the whole app - used both to restore a session when
 * a zone loads (`<SessionBootstrap/>`) and to recover from a 401 (`jwtBearerStrategy`).
 * Concurrent calls in the same tab share one request (`inflight`); calls in other tabs
 * or zones queue behind the Web Lock.
 */
export function refreshSession(): Promise<SessionPayload | null> {
  inflight ??= withSessionLock(requestRefresh).finally(() => {
    inflight = null;
  });
  return inflight;
}
