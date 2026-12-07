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
  /** The enabled methods, in display order (`authMethods`, from
   * `NEXT_PUBLIC_AUTH_METHODS`) - both, or just one of them. Never empty. */
  methods: readonly AuthMethod[];
  /** Already sanitized (`resolveReturnTo()`). */
  returnTo: string;
}

/**
 * The login page. Shows one form per enabled method (separated by an "or" divider) only
 * once the session is known to be anonymous: while `<SessionBootstrap/>` is still
 * checking ("unknown") it shows a status instead of flashing a form, and an existing or
 * new session leaves for `returnTo`.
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
