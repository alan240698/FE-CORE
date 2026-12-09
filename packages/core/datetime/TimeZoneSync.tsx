"use client";

import { useEffect } from "react";
import {
  LEGACY_TIME_ZONE_COOKIE_NAME,
  TIME_ZONE_COOKIE_NAME,
  getBrowserTimeZone,
  isTimeZone,
  useLocale,
} from "@archetype/i18n";
import { useAuth } from "../auth/useAuth";

/**
 * Zone to show dates in, or null to keep the current one. Order: profile zone (backend
 * ticket 7), then the saved cookie, then the browser's zone.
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
    .some((part) =>
      [TIME_ZONE_COOKIE_NAME, LEGACY_TIME_ZONE_COOKIE_NAME].some((name) =>
        part.trim().startsWith(`${name}=`),
      ),
    );
}

/**
 * Syncs the page's time zone with the profile (or browser) and saves it in the cookie
 * for the next server render. Mount once per app inside `<StoreProvider>`.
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
