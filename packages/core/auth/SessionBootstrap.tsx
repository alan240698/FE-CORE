"use client";

import { useEffect } from "react";
import { useDispatch, useStore } from "react-redux";
import { clearCredentials, setCredentials } from "./authSlice";
import type { AuthState } from "./authSlice";
import { refreshSession } from "./sessionClient";

/**
 * Restores the session once, when a zone loads: every cross-zone navigation is a full
 * page load (Multi-Zones), which wipes the in-memory access token - this asks the
 * session route for a new one using the HttpOnly refresh cookie, then resolves
 * `auth.sessionStatus` to "authenticated" or "anonymous" (it starts as "unknown", so
 * the UI can hold off on showing a login form until this finishes).
 *
 * Mount it ONCE per app, inside `<StoreProvider>` (each app's `providers.tsx`). Kept a
 * separate component rather than baked into `StoreProvider` so tests rendering through
 * `StoreProvider` (`@archetype/test-utils`) don't make a network call on every mount.
 *
 * Runs once per mount (reads the store directly instead of subscribing, so a later
 * logout - which nulls the token - does not re-trigger it). React StrictMode's
 * double-mount in development is harmless: `refreshSession()` shares one in-flight
 * request.
 */
export function SessionBootstrap() {
  const dispatch = useDispatch();
  const store = useStore<{ auth: AuthState }>();

  useEffect(() => {
    // Already authenticated (e.g. a login completed before this mounted) - nothing to restore.
    if (store.getState().auth.accessToken !== null) return;

    let cancelled = false;

    void refreshSession().then((session) => {
      if (cancelled) return;
      dispatch(session ? setCredentials(session) : clearCredentials());
    });

    return () => {
      cancelled = true;
    };
  }, [dispatch, store]);

  return null;
}
