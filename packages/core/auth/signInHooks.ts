"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { getAuthErrorKind } from "./authErrors";
import type { AuthErrorKind } from "./authErrors";
import { SSO_CODE_PARAM } from "./authRoutes";
import { useExchangeSsoMutation, useLoginMutation } from "./authSession";
import type { LoginCredentials } from "./authSession";
import type { AuthState, SessionStatus } from "./authSlice";
import { navigateAfterSignIn } from "./signInNavigation";

/**
 * The sign-in pages' BEHAVIOUR, separate from how they look - any login UI (the shell's
 * pages today, a re-login dialog tomorrow) reuses these instead of re-deriving it.
 */

/**
 * Leaves for `returnTo` as soon as there is a session - whether it was restored by
 * `<SessionBootstrap/>` (already signed in when the page opened) or just created by a
 * login. Returns the current status, so the page can hold off rendering a form while
 * it is still `"unknown"`.
 */
export function useRedirectWhenSignedIn(returnTo: string): SessionStatus {
  const sessionStatus = useSelector((state: { auth: AuthState }) => state.auth.sessionStatus);

  useEffect(() => {
    if (sessionStatus === "authenticated") navigateAfterSignIn(returnTo);
  }, [sessionStatus, returnTo]);

  return sessionStatus;
}

export interface PasswordSignIn {
  signIn: (credentials: LoginCredentials) => void;
  isSubmitting: boolean;
  /** `null` until an attempt fails; cleared by the next attempt. */
  errorKind: AuthErrorKind | null;
}

/** Password sign-in. Success needs no handling here: the login mutation stores the
 * session, and `useRedirectWhenSignedIn()` takes it from there. */
export function usePasswordSignIn(): PasswordSignIn {
  const [login, { isLoading, error, isError }] = useLoginMutation();

  const signIn = useCallback(
    (credentials: LoginCredentials) => {
      void login(credentials);
    },
    [login],
  );

  return {
    signIn,
    isSubmitting: isLoading,
    errorKind: isError ? getAuthErrorKind(error) : null,
  };
}

export type SsoCallbackState =
  { status: "exchanging" } | { status: "error"; reason: "missingCode" | AuthErrorKind };

/** Removes the one-time code from the address bar (and so from history, and from the
 * `Referer` of anything this page loads) before it is used. */
function dropCodeFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(SSO_CODE_PARAM)) return;
  url.searchParams.delete(SSO_CODE_PARAM);
  window.history.replaceState(window.history.state, "", url);
}

/**
 * Finishes an SSO sign-in on the callback page: exchanges the one-time `code` for a
 * session, then leaves for `returnTo`. The code is single-use, so the exchange runs at
 * most once per mount - React StrictMode's double effect in development would
 * otherwise send it twice and the 2nd call would always fail.
 */
export function useSsoCallback(code: string | null, returnTo: string): SsoCallbackState {
  const [exchangeSso] = useExchangeSsoMutation();
  const [state, setState] = useState<SsoCallbackState>(
    code ? { status: "exchanging" } : { status: "error", reason: "missingCode" },
  );
  const startedRef = useRef(false);

  useEffect(() => {
    if (!code || startedRef.current) return;
    startedRef.current = true;
    dropCodeFromUrl();

    exchangeSso({ code })
      .unwrap()
      .then(() => navigateAfterSignIn(returnTo))
      .catch((error: unknown) => setState({ status: "error", reason: getAuthErrorKind(error) }));
  }, [code, returnTo, exchangeSso]);

  return state;
}
