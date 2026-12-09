import { House, Ticket } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { WorkspaceMessages } from "./messages";

/** The Multi-Zones app that serves a page - the shell, or a module's own zone. */
export const WORKSPACE_ZONES = [
  "shell",
  "it-ticket",
  // create-module inserts new zones above this line.
] as const;
export type WorkspaceZone = (typeof WORKSPACE_ZONES)[number];

type MessageKey = keyof WorkspaceMessages;

export interface WorkspacePageDefinition {
  id: string;
  zone: WorkspaceZone;
  /** Absolute path on the shared origin, basePath included (e.g. "/it-ticket"). */
  path: string;
  icon: LucideIcon;
  labelKey: MessageKey;
  descriptionKey: MessageKey;
  /** Shown to everyone, whatever the user's menu grants (the home page). */
  alwaysVisible?: boolean;
}

/**
 * Every page the workspace chrome (sidebar, tabs, quick search, new-tab dialog) can open,
 * across every zone - the ONE list. A new module = one entry here (+ its zone in
 * WORKSPACE_ZONES) + its two message keys in messages.ts. Which of them a user actually
 * sees follows their menu (`grantedPaths`).
 */
export const WORKSPACE_PAGES: readonly WorkspacePageDefinition[] = [
  {
    id: "home",
    zone: "shell",
    path: "/",
    icon: House,
    labelKey: "navHome",
    descriptionKey: "homePageDescription",
    alwaysVisible: true,
  },
  {
    id: "it-ticket",
    zone: "it-ticket",
    path: "/it-ticket",
    icon: Ticket,
    labelKey: "navItTicket",
    descriptionKey: "itTicketPageDescription",
  },
  // create-module inserts new pages above this line.
];
