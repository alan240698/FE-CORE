"use client";

import { useCallback } from "react";
import { useGrantedMenuPaths } from "../menu/useMenu";
import type { MenuGrants } from "../menu/useMenu";
import { useLogoutMutation } from "./authSession";
import { useRedirectWhenSignedOut } from "./signInHooks";
import { useAuth } from "./useAuth";

export interface WorkspaceSession {
  /** The signed-in user's display name, if any. */
  accountName: string | undefined;
  /** The signed-in user's id, if any - scopes per-user browser state. */
  accountId: string | undefined;
  /** Which pages to offer - see `MenuGrants`. */
  grantedPaths: MenuGrants;
  /** Ends the session here and in every other tab (`useLogoutMutation`). */
  onSignOut: () => void;
}

/**
 * Everything a zone's workspace chrome needs from the session, in one hook - so wiring a
 * zone stays a few lines. Also sends the visitor to the login page once the session is
 * gone (`useRedirectWhenSignedOut()`).
 */
export function useWorkspaceSession(): WorkspaceSession {
  useRedirectWhenSignedOut();
  const { user } = useAuth();
  const grantedPaths = useGrantedMenuPaths();
  const [logout] = useLogoutMutation();

  const onSignOut = useCallback(() => {
    void logout();
  }, [logout]);

  return { accountName: user?.displayName, accountId: user?.id, grantedPaths, onSignOut };
}
