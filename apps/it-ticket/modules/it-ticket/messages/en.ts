import { createMessages } from "@archetype/i18n";

export const en = createMessages({
  loading: "Loading...",
  loadError: "Could not load the ticket list",
  emptyList: "No tickets",
  filterLabel: "Filter by status:",
  overdueSuffix: " (overdue)",
  columnTitle: "Title",
  columnStatus: "Status",
  columnCreated: "Created",
  statusAll: "All",
  statusOpen: "Open",
  statusInProgress: "In progress",
  statusResolved: "Resolved",
  statusClosed: "Closed",
});
