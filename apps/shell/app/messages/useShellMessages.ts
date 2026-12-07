"use client";

import { pickMessages, useLocale } from "@archetype/i18n";
import { SHELL_MESSAGES } from "./index";
import type { ShellMessageCatalog } from "./index";

/** This app's catalog in the CURRENT locale, for a Client Component. Follows the
 * language switcher instantly (it updates client state without re-rendering Server
 * Components - so client-rendered text should come from here, not from props a Server
 * Component computed). */
export function useShellMessages(): ShellMessageCatalog {
  const { locale } = useLocale();
  return pickMessages(locale, SHELL_MESSAGES);
}
