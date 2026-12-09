import {
  SESSION_API_BASE,
  SESSION_CSRF_HEADER,
  SESSION_CSRF_VALUE,
  SESSION_LOCK_NAME,
  SessionPayloadSchema,
} from "./sessionContract";
import type { SessionAction, SessionPayload } from "./sessionContract";

/** A hung backend must not leave the app stuck on `sessionStatus: "unknown"`. */
export const SESSION_REQUEST_TIMEOUT_MS = 15_000;

/** Headers for every session-route request (the CSRF header). */
export const SESSION_REQUEST_HEADERS: Readonly<Record<string, string>> = {
  [SESSION_CSRF_HEADER]: SESSION_CSRF_VALUE,
};

/**
 * Absolute same-origin URL of a session action, so no zone's `basePath` gets prepended
 * (the handlers live at the origin root).
 */
export function sessionActionUrl(action: SessionAction): string {
  const path = `${SESSION_API_BASE}/${action}`;
  return typeof window === "undefined" ? path : new URL(path, window.location.origin).toString();
}

/**
 * Runs `task` under the cross-tab session lock. Refresh tokens are single-use and
 * rotate, so two tabs refreshing at once would reuse a cookie and log one out.
 * Runs unlocked where Web Locks is missing; the server grace period (IAM/001) is the
 * backstop.
 */
export async function withSessionLock<T>(task: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks?.request) {
    // DOM typings give Promise<Promise<T>>; `await` flattens it to T.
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

    // 401 = no session; expected.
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
 * The app's single refresh entry point: new session from the refresh cookie, or `null`.
 * Never throws. Same-tab calls share one request; other tabs queue on the Web Lock.
 */
export function refreshSession(): Promise<SessionPayload | null> {
  inflight ??= withSessionLock(requestRefresh).finally(() => {
    inflight = null;
  });
  return inflight;
}
