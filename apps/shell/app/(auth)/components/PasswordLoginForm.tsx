"use client";

import type { FormEvent } from "react";
import { usePasswordSignIn } from "@archetype/core";
import { Box, Button, TextField } from "@archetype/shared";
import { AuthAlert } from "./AuthFeedback";
import { AUTH_STYLES, LOGIN_FIELDS, SIGN_IN_ERROR_KEYS } from "./authUi";
import type { LoginFormProps } from "./authUi";

/** Email/username + password. Success needs no handling here: the session is stored by
 * the login mutation and the page's `useRedirectWhenSignedIn()` leaves for `returnTo`. */
export function PasswordLoginForm({ messages: t, isOnlyMethod }: LoginFormProps) {
  const { signIn, isSubmitting, errorKind } = usePasswordSignIn();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    signIn({
      email: String(form.get(LOGIN_FIELDS.email) ?? ""),
      password: String(form.get(LOGIN_FIELDS.password) ?? ""),
    });
  };

  return (
    <Box as="form" className={AUTH_STYLES.form} onSubmit={handleSubmit}>
      {errorKind ? <AuthAlert message={t[SIGN_IN_ERROR_KEYS[errorKind]]} /> : null}

      <TextField
        label={t.signInEmailLabel}
        name={LOGIN_FIELDS.email}
        type="text"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        autoFocus={isOnlyMethod}
        disabled={isSubmitting}
      />
      <TextField
        label={t.signInPasswordLabel}
        name={LOGIN_FIELDS.password}
        type="password"
        autoComplete="current-password"
        required
        disabled={isSubmitting}
      />

      <Button type="submit" fullWidth loading={isSubmitting}>
        {t.signInSubmit}
      </Button>
    </Box>
  );
}
