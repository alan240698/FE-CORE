"use client";

import { useEffect } from "react";
import { useDispatch, useStore } from "react-redux";
import { clearCredentials, setCredentials, signedOut } from "./authSlice";
import type { AuthState } from "./authSlice";
import { subscribeToSessionEvents } from "./sessionBroadcast";
import { refreshSession } from "./sessionClient";

/**
 * Restores the session from the refresh cookie when a zone loads (full page loads wipe
 * the in-memory token), and signs out when another tab does. Mount once per app inside
 * `<StoreProvider>`; kept separate so tests using StoreProvider make no network call.
 * Reads the store instead of subscribing so a later logout doesn't re-trigger it.
 */
export function SessionBootstrap() {
  const dispatch = useDispatch();
  const store = useStore<{ auth: AuthState }>();

  useEffect(() => {
    // Already signed in; nothing to restore.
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

  useEffect(
    () =>
      subscribeToSessionEvents((event) => {
        if (event === "signedOut") dispatch(signedOut());
      }),
    [dispatch],
  );

  return null;
}
