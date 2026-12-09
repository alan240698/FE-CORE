"use client";

import { useAuth } from "@archetype/core";
import { useShellMessages } from "../messages/useShellMessages";

/** The signed-in user's name, or the guest wording while there is no session. */
export function UserStatus() {
  const { user } = useAuth();
  const t = useShellMessages();
  return (
    <p className="text-neutral-600 text-sm">
      {t.userGreetingPrefix}
      {user?.displayName ?? t.userGuest}
    </p>
  );
}
