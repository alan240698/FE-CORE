"use client";

import { useAuth } from "@archetype/core";
import { pickMessages, useLocale } from "@archetype/i18n";
import { en } from "../messages/en";
import { vi } from "../messages/vi";

/**
 * Dogfoods useAuth() with a real consumer - previously 0 app called it anywhere (see
 * audit-nextjs-core-principal-architect-2026-11-26.md, finding D-9). Only the guest
 * fallback is exercised for real today - there is no login flow wired up yet (see root
 * CLAUDE.md's "Known pending item"), so accessToken/user stay empty until that exists.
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
