"use client";

import { useAuth } from "@archetype/core";
import { pickMessages, useLocale } from "@archetype/i18n";
import { en } from "../messages/en";
import { vi } from "../messages/vi";

/**
 * Dogfoods useAuth() with a real consumer - previously 0 app called it anywhere (see
 * audit-nextjs-core-principal-architect-2026-11-26.md, finding D-9). Shows the signed-in
 * user's name once `<SessionBootstrap/>` or the login page (`(auth)/login`) has stored
 * a session, and the guest wording while there is none.
 */
export function UserStatus() {
  const { user } = useAuth();
  const { locale } = useLocale();
  const t = pickMessages(locale, { en, vi });
  return (
    <p className="text-neutral-600 text-sm">
      {t.userGreetingPrefix}
      {user?.displayName ?? t.userGuest}
    </p>
  );
}
