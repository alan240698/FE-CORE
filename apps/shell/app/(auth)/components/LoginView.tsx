"use client";

import { Fragment } from "react";
import type { AuthMethod } from "@archetype/core";
import { useRedirectWhenSignedIn } from "@archetype/core";
import { Box, Divider } from "@archetype/shared";
import { useShellMessages } from "../../messages/useShellMessages";
import { AuthStatus } from "./AuthFeedback";
import { AuthPanel } from "./AuthPanel";
import { AUTH_STYLES, SIGN_IN_METHOD_DIVIDER_KEY, getSignInSubtitleKey } from "./authUi";
import { LOGIN_FORMS } from "./loginForms";

export interface LoginViewProps {
  /** Enabled methods in display order (`NEXT_PUBLIC_AUTH_METHODS`). Never empty. */
  methods: readonly AuthMethod[];
  /** Already sanitized (`resolveReturnTo()`). */
  returnTo: string;
}

/**
 * Login page: one form per enabled method, divided by "or". Forms show only once the
 * session is known to be anonymous (no flash while it's "unknown"); a session
 * redirects to `returnTo`.
 */
export function LoginView({ methods, returnTo }: LoginViewProps) {
  const t = useShellMessages();
  const sessionStatus = useRedirectWhenSignedIn(returnTo);

  if (sessionStatus !== "anonymous") {
    const message = sessionStatus === "unknown" ? t.signInCheckingSession : t.signInRedirecting;
    return (
      <AuthPanel title={t.signInTitle}>
        <AuthStatus message={message} />
      </AuthPanel>
    );
  }

  return (
    <AuthPanel title={t.signInTitle} description={t[getSignInSubtitleKey(methods)]}>
      <Box className={AUTH_STYLES.methods}>
        {methods.map((method, index) => {
          const LoginForm = LOGIN_FORMS[method];
          return (
            <Fragment key={method}>
              {index > 0 ? <Divider label={t[SIGN_IN_METHOD_DIVIDER_KEY]} /> : null}
              <LoginForm messages={t} returnTo={returnTo} isOnlyMethod={methods.length === 1} />
            </Fragment>
          );
        })}
      </Box>
    </AuthPanel>
  );
}
