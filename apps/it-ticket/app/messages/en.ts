import { createMessages } from "@archetype/i18n";

export const en = createMessages({
  heading: "IT Ticket",
  newTicketButton: "New ticket",
  errorTitle: "An unexpected error occurred",
  errorRetry: "Retry",
  notFoundTitle: "Page not found",
  pageLoading: "Loading...",
  // No login flow wired up yet (see root CLAUDE.md's "Known pending item") - every
  // visitor is the guest, same as apps/shell/app/messages's own userGuest.
  userGuest: "Guest",
  // App shell chrome (AppShell/AppSidebar/AppHeader, @archetype/shared) - see
  // apps/shell/app/messages/en.ts's own comment for why these are duplicated per app.
  brandName: "Archetype Group",
  productName: "Intranet portal",
  navHome: "Home",
  settingsLabel: "Settings",
  notificationsLabel: "Notifications",
  languageLabel: "Language",
});
