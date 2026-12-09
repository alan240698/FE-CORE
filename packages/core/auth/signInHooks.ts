"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { getAuthErrorKind } from "./authErrors";
import type { AuthErrorKind } from "./authErrors";
import { SSO_CODE_PARAM, buildLoginPath } from "./authRoutes";
import { useExchangeSsoMutation, useLoginMutation } from "./authSession";
import type { LoginCredentials } from "./authSession";
import type { AuthState, SessionStatus } from "./authSlice";
import { requireSignIn } from "./signInRequirement";
import { navigateAfterSignIn } from "./signInNavigation";

/** Sign-in page behaviour, reusable by any login UI. */

/**
 * Leaves for `returnTo` once a session exists (restored or just created). Returns the
 * status so the page can hold off rendering while `"unknown"`.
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

/** Password sign-in. On success `useRedirectWhenSignedIn()` takes over. */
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

/** Removes the one-time code from the URL so it can't leak via history or `Referer`. */
function dropCodeFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(SSO_CODE_PARAM)) return;
  url.searchParams.delete(SSO_CODE_PARAM);
  window.history.replaceState(window.history.state, "", url);
}

/**
 * Exchanges the SSO code for a session, then leaves for `returnTo`. Runs once per mount:
 * the code is single-use and StrictMode's double effect would make the 2nd call fail.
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

/**
 * Sends the visitor to the login page (coming back here afterwards) as soon as the
 * session is known to be gone - expired, revoked, or signed out in another tab. The
 * proxy only catches a missing cookie; this catches everything after page load. Off when
 * `NEXT_PUBLIC_AUTH_REQUIRE_SIGN_IN` is "false".
 */
export function useRedirectWhenSignedOut(): void {
  const sessionStatus = useSelector((state: { auth: AuthState }) => state.auth.sessionStatus);

  useEffect(() => {
    if (!requireSignIn || sessionStatus !== "anonymous") return;
    const { pathname, search } = window.location;
    window.location.replace(buildLoginPath(`${pathname}${search}`));
  }, [sessionStatus]);
}
