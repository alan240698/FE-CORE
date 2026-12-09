"use client";

import { useState } from "react";
import { startSsoSignIn } from "@archetype/core";
import { Button } from "@archetype/shared";
import type { LoginFormProps } from "./authUi";

/** Hands the browser to the backend's Microsoft SSO; the callback page finishes sign-in. */
export function SsoLoginForm({ messages: t, returnTo }: LoginFormProps) {
  // Stays loading until the page leaves, so a double click can't start 2 SSO flows.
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
