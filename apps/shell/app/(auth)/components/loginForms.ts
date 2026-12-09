import type { ComponentType } from "react";
import type { AuthMethod } from "@archetype/core";
import type { LoginFormProps } from "./authUi";
import { PasswordLoginForm } from "./PasswordLoginForm";
import { SsoLoginForm } from "./SsoLoginForm";

/**
 * Login form per auth method (`NEXT_PUBLIC_AUTH_METHODS`). A new method = a new form
 * plus one entry here. Module scope keeps each a stable component type.
 */
export const LOGIN_FORMS: Record<AuthMethod, ComponentType<LoginFormProps>> = {
  password: PasswordLoginForm,
  sso: SsoLoginForm,
};
