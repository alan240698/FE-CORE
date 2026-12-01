"use client";

import Link from "next/link";
import { House, Ticket } from "lucide-react";
import { StoreProvider } from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { AppShell, LanguageSwitcher } from "@archetype/shared";
import { ticketReducer } from "../modules/it-ticket/store/ticketSlice";

/** The subset of this app's i18n messages AppShell's chrome needs - typed narrowly
 * (not the full `typeof en`) so this file doesn't need to import a specific locale
 * file just for its shape. */
interface ShellMessages {
  brandName: string;
  productName: string;
  navHome: string;
  heading: string;
  userGuest: string;
  settingsLabel: string;
  notificationsLabel: string;
  languageLabel: string;
}

/**
 * This file MUST be a separate "use client" module instead of calling StoreProvider
 * directly in layout.tsx - confirmed with a real build: layout.tsx is a Server
 * Component by default, and passing ticketReducer (a FUNCTION) as a prop straight
 * down to StoreProvider (a Client Component) gets blocked by Next.js with "Functions
 * cannot be passed directly to Client Components" (a function cannot be serialized
 * across the RSC boundary). This file runs ENTIRELY on the client, so it imports and
 * uses ticketReducer within the same module - it is no longer "crossing a boundary".
 *
 * `locale`/`messages` (a plain string and a plain string record, both serializable)
 * ARE safe to pass down from layout.tsx (unlike ticketReducer above) - layout.tsx
 * reads them from the request's cookie/i18n messages via `next/headers`/
 * `@archetype/i18n`, this file only mirrors the locale into LocaleProvider's
 * client-side Context and passes the already-localized strings straight through to
 * AppShell (see .claude/rules/general.md #3 - no UI text is hardcoded here).
 *
 * AppShell lives here (not in layout.tsx) because its header needs LanguageSwitcher,
 * which needs LocaleProvider's Context - see @archetype/i18n's own doc comment.
 */
export function Providers({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages: ShellMessages;
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={locale}>
      <StoreProvider extraReducers={{ ticket: ticketReducer }}>
        <AppShell
          brandName={messages.brandName}
          productName={messages.productName}
          navItems={[
            // Cross-zone (shell, a different Next.js app and origin from this
            // app's own basePath-scoped routing) - `external: true` so this
            // always renders as a plain <a>, never through `linkComponent`
            // (`next/link`'s `Link` would prepend THIS app's own basePath,
            // "/it-ticket", onto "/" - confirmed by a real bug: it produced
            // "/it-ticket/it-ticket" before this flag existed).
            { label: messages.navHome, href: "/", icon: <House />, external: true },
            // Same-zone self-link - "/" (not "/it-ticket") because `Link`
            // auto-prepends this app's own basePath to a basePath-RELATIVE
            // href, correctly producing "/it-ticket".
            { label: messages.heading, href: "/", icon: <Ticket />, active: true },
          ]}
          userName={messages.userGuest}
          linkComponent={Link}
          notificationsLabel={messages.notificationsLabel}
          headerContent={<LanguageSwitcher ariaLabel={messages.languageLabel} />}
        >
          {children}
        </AppShell>
      </StoreProvider>
    </LocaleProvider>
  );
}
