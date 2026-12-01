"use client";

import { StoreProvider } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { LanguageSwitcher } from "@archetype/shared";
import { ticketReducer } from "../modules/it-ticket/store/ticketSlice";

/**
 * This file MUST be a separate "use client" module instead of calling StoreProvider
 * directly in layout.tsx - confirmed with a real build: layout.tsx is a Server
 * Component by default, and passing ticketReducer (a FUNCTION) as a prop straight
 * down to StoreProvider (a Client Component) gets blocked by Next.js with "Functions
 * cannot be passed directly to Client Components" (a function cannot be serialized
 * across the RSC boundary). This file runs ENTIRELY on the client, so it imports and
 * uses ticketReducer within the same module - it is no longer "crossing a boundary".
 *
 * `locale` (a plain string, serializable) IS safe to pass down from layout.tsx (unlike
 * ticketReducer above) - layout.tsx reads it from the request's cookie via
 * `next/headers`, this file only mirrors it into LocaleProvider's client-side Context.
 */
export function Providers({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <LocaleProvider initialLocale={locale}>
      <div className="flex justify-end p-2">
        <LanguageSwitcher />
      </div>
      <StoreProvider extraReducers={{ ticket: ticketReducer }}>{children}</StoreProvider>
    </LocaleProvider>
  );
}
