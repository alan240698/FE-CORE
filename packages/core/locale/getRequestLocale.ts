import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME } from "@archetype/i18n";

/** Raw locale cookie for this request (Server Components only). Unvalidated: callers use `isLocale()`. */
export async function getRequestLocale(): Promise<string | undefined> {
  return (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
}
