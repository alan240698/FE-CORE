import { getRequestLocale } from "@archetype/core/server";
import { pickMessages } from "@archetype/i18n";
import { SHELL_MESSAGES } from "./index";
import type { ShellMessageCatalog } from "./index";

/** This request's catalog, for a Server Component (layout, page, metadata). Server-only
 * (reads the locale cookie via `next/headers`) - never import it from a Client
 * Component; use `SHELL_MESSAGES` + `useLocale()` there. */
export async function getServerMessages(): Promise<ShellMessageCatalog> {
  return pickMessages(await getRequestLocale(), SHELL_MESSAGES);
}
