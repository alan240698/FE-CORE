"use client";

import { useRouter } from "next/navigation";
import {
  SessionBootstrap,
  StoreProvider,
  TimeZoneSync,
  useWorkspaceSession,
} from "@archetype/core";
import { LocaleProvider } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { WorkspaceChrome } from "@archetype/shared";
import { IT_TICKET_REDUCERS } from "@/modules/it-ticket";
import basePath from "../base-path.generated.js";

/**
 * Client context for the whole app. A separate "use client" module because a Server
 * Component (layout.tsx) can't pass the reducers - functions - to a Client Component.
 */
export function Providers({
  locale,
  timeZone,
  children,
}: {
  locale: Locale;
  /** Already resolved server-side (`getRequestTimeZone()`). */
  timeZone: string;
  children: React.ReactNode;
}) {
  return (
    <LocaleProvider initialLocale={locale} initialTimeZone={timeZone}>
      <StoreProvider extraReducers={IT_TICKET_REDUCERS}>
        <SessionBootstrap />
        <TimeZoneSync />
        <ItTicketWorkspace>{children}</ItTicketWorkspace>
      </StoreProvider>
    </LocaleProvider>
  );
}

/** This zone's side of the shared workspace chrome (one page today: "it-ticket"). */
function ItTicketWorkspace({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useWorkspaceSession();

  return (
    <WorkspaceChrome
      zone="it-ticket"
      basePath={basePath}
      currentPageId="it-ticket"
      router={router}
      {...session}
    >
      {children}
    </WorkspaceChrome>
  );
}
