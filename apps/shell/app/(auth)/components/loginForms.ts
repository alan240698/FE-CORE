import type { ComponentType } from "react";
import type { AuthMethod } from "@archetype/core";
import type { LoginFormProps } from "./authUi";
import { PasswordLoginForm } from "./PasswordLoginForm";
import { SsoLoginForm } from "./SsoLoginForm";

/**
 * The login form for each method the backend can have turned on (`authMethods`, from
 * `NEXT_PUBLIC_AUTH_METHODS`). A new method (e.g. OTP, once the backend has it) = a new
 * form component + one entry here; the page itself doesn't change. Module scope, so
 * each entry is a stable component type for React.
 */
export const LOGIN_FORMS: Record<AuthMethod, ComponentType<LoginFormProps>> = {
  password: PasswordLoginForm,
  sso: SsoLoginForm,
};
