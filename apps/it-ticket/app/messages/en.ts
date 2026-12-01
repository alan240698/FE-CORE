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
});
