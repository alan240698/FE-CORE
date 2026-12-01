"use client";

import { House, Ticket } from "lucide-react";
import { StoreProvider } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { AppShell, LanguageSwitcher } from "@archetype/shared";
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
 * `locale`/`userName` (plain strings, serializable) ARE safe to pass down from
 * layout.tsx (unlike ticketReducer above) - layout.tsx reads them from the request's
 * cookie/i18n messages via `next/headers`/`@archetype/i18n`, this file only mirrors
 * the locale into LocaleProvider's client-side Context and passes userName straight
 * through to AppShell.
 *
 * AppShell lives here (not in layout.tsx) because its header needs LanguageSwitcher,
 * which needs LocaleProvider's Context - see @archetype/i18n's own doc comment.
 */
export function Providers({
  locale,
  userName,
  children,
}: {
  locale: Locale;
  userName: string;
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={locale}>
      <StoreProvider extraReducers={{ ticket: ticketReducer }}>
        <AppShell
          brandName="Archetype Group"
          productName="Intranet portal"
          navItems={[
            { label: "Home", href: "/", icon: <House /> },
            { label: "IT Ticket", href: "/it-ticket", icon: <Ticket />, active: true },
          ]}
          userName={userName}
          headerContent={<LanguageSwitcher />}
        >
          {children}
        </AppShell>
      </StoreProvider>
    </LocaleProvider>
  );
}
