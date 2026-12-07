"use client";

import { buildLoginPath, useSsoCallback } from "@archetype/core";
import { Link } from "@archetype/shared";
import { useShellMessages } from "../../messages/useShellMessages";
import { AuthAlert, AuthStatus } from "./AuthFeedback";
import { AuthPanel } from "./AuthPanel";
import { SSO_CALLBACK_ERROR_KEYS } from "./authUi";

export interface SsoCallbackViewProps {
  /** The one-time `sso_code` the backend's SSO callback put in the URL, or `null`. */
  code: string | null;
  /** Already sanitized (`resolveReturnTo()`). */
  returnTo: string;
}

/** The page the SSO flow comes back to: exchanges the one-time code for a session, then
 * leaves for `returnTo` (`useSsoCallback`). On failure, explains why and links back to
 * the login page, keeping `returnTo`. */
export function SsoCallbackView({ code, returnTo }: SsoCallbackViewProps) {
  const t = useShellMessages();
  const state = useSsoCallback(code, returnTo);

  if (state.status === "exchanging") {
    return (
      <AuthPanel title={t.signInTitle}>
        <AuthStatus message={t.signInRedirecting} />
      </AuthPanel>
    );
  }

  return (
    <AuthPanel
      title={t.signInTitle}
      footer={<Link href={buildLoginPath(returnTo)}>{t.signInBackToLogin}</Link>}
    >
      <AuthAlert message={t[SSO_CALLBACK_ERROR_KEYS[state.reason]]} />
    </AuthPanel>
  );
}
