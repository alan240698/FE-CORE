"use client";

import { useState } from "react";
import { startSsoSignIn } from "@archetype/core";
import { Button } from "@archetype/shared";
import type { LoginFormProps } from "./authUi";

/** One button: hands the browser to the backend's SSO (Microsoft). The flow comes back
 * to the SSO callback page, which finishes the sign-in. */
export function SsoLoginForm({ messages: t, returnTo }: LoginFormProps) {
  // Stays "loading" until the browser actually leaves - stops a double click from
  // starting 2 SSO flows.
  const [redirecting, setRedirecting] = useState(false);

  return (
    <Button
      fullWidth
      loading={redirecting}
      onClick={() => {
        setRedirecting(true);
        startSsoSignIn(returnTo);
      }}
    >
      {t.signInWithSso}
    </Button>
  );
}
