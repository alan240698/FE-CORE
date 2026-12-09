import { createMessages } from "@archetype/i18n";

// The workspace chrome's wording lives in @archetype/shared (one copy for every zone).
export const en = createMessages({
  heading: "IT Ticket",
  newTicketButton: "New ticket",
  errorTitle: "An unexpected error occurred",
  errorRetry: "Retry",
  notFoundTitle: "Page not found",
  pageLoading: "Loading...",
});
