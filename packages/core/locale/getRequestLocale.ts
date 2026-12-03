import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME } from "@archetype/i18n";

/**
 * The raw locale cookie value for the current request, straight off `next/headers`'s
 * `cookies()` - a Server Component only helper (see ./server.ts's own doc comment on
 * why this can't live in index.ts). Returns the SAME `string | undefined` shape
 * `pickMessages()` already accepts (no validation/fallback here - `isLocale()` +
 * `DEFAULT_LOCALE` stay the caller's job, same as every existing call site), so this
 * is a pure dedup of the repeated `(await cookies()).get(LOCALE_COOKIE_NAME)?.value`
 * line, not a behavior change.
 */
export async function getRequestLocale(): Promise<string | undefined> {
  return (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
}
