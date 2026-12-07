"use client";

import { useEffect } from "react";
import { TIME_ZONE_COOKIE_NAME, getBrowserTimeZone, isTimeZone, useLocale } from "@archetype/i18n";
import { useAuth } from "../auth/useAuth";

/**
 * Which zone the viewer should see dates in, given what's known on the client - or null
 * to keep the current one. The resolution order, most-preferred first:
 *
 * 1. the zone in the user's profile (backend ticket 7) - an explicit choice, wins
 *    everywhere and on every device;
 * 2. a zone already saved in the cookie - keep it (it was the profile's or the
 *    browser's on an earlier visit);
 * 3. the browser's own zone - first visit, nothing saved yet.
 *
 * (The org default, `defaultTimeZone`, is what the server rendered with before any of
 * these is known - `getRequestTimeZone()`.)
 */
export function choosePreferredTimeZone({
  profileTimeZone,
  hasSavedTimeZone,
  browserTimeZone,
}: {
  profileTimeZone: string | null;
  hasSavedTimeZone: boolean;
  browserTimeZone: string | null;
}): string | null {
  if (isTimeZone(profileTimeZone)) {
    return profileTimeZone;
  }

  if (hasSavedTimeZone) {
    return null;
  }

  return isTimeZone(browserTimeZone) ? browserTimeZone : null;
}

function hasSavedTimeZoneCookie(): boolean {
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${TIME_ZONE_COOKIE_NAME}=`));
}

/**
 * Keeps the page's time zone (`<LocaleProvider>`) in line with the user's profile and,
 * failing that, their browser - and saves it in the cookie so the next server render
 * uses it too. Renders nothing.
 *
 * Mount it ONCE per app, inside `<StoreProvider>` (it reads the session user), next to
 * `<SessionBootstrap/>` - see each app's `providers.tsx`.
 */
export function TimeZoneSync() {
  const profileTimeZone = useAuth().user?.timeZone ?? null;
  const { timeZone, setTimeZone } = useLocale();

  useEffect(() => {
    const preferred = choosePreferredTimeZone({
      profileTimeZone,
      hasSavedTimeZone: hasSavedTimeZoneCookie(),
      browserTimeZone: getBrowserTimeZone(),
    });

    if (preferred && preferred !== timeZone) {
      setTimeZone(preferred);
    }
  }, [profileTimeZone, timeZone, setTimeZone]);

  return null;
}
