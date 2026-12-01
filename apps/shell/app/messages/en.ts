import { createMessages } from "@archetype/i18n";

export const en = createMessages({
  heading: "Archetype Group Intranet",
  navLoading: "Loading menu...",
  navError: "Could not load the menu",
  navEmpty: "No module has been granted yet",
  userGreetingPrefix: "Hello, ",
  userGuest: "Guest",
  errorTitle: "An unexpected error occurred",
  errorRetry: "Retry",
  notFoundTitle: "Page not found",
  // App shell chrome (AppShell/AppSidebar/AppHeader, @archetype/shared) - these take
  // every visible string as a prop specifically so no app hardcodes UI text inside
  // that Next.js-free package (see .claude/rules/general.md #3).
  brandName: "Archetype Group",
  productName: "Intranet portal",
  navHome: "Home",
  navItTicket: "IT Ticket",
  settingsLabel: "Settings",
  notificationsLabel: "Notifications",
  languageLabel: "Language",
});
