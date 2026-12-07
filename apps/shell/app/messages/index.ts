import { en } from "./en";
import { vi } from "./vi";

/** Every locale's catalog for this app - `pickMessages(locale, SHELL_MESSAGES)`. Safe
 * to import anywhere (Client Components included); the server-only per-request helper
 * is in `./server.ts`, kept separate because it reads `next/headers`. */
export const SHELL_MESSAGES = { en, vi };

export type ShellMessageCatalog = typeof en;
