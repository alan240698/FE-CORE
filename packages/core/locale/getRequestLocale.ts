import { cookies } from "next/headers";
import { LEGACY_LOCALE_COOKIE_NAME, LOCALE_COOKIE_NAME } from "@archetype/i18n";

/** Raw locale cookie for this request (Server Components only). Unvalidated: callers use `isLocale()`. */
export async function getRequestLocale(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(LOCALE_COOKIE_NAME)?.value ?? store.get(LEGACY_LOCALE_COOKIE_NAME)?.value;
}
