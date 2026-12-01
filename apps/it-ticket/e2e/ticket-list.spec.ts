import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Critical-path test (per the project's minimal-E2E policy - see
 * nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 4.5): exactly 1 smoke test for
 * cross-zone JWT login/redirect, plus 1 critical-path test per newly-migrated module's
 * core write/read action - not full coverage of every screen.
 *
 * NOTE: the cross-zone login smoke test is intentionally NOT implemented yet - there is
 * no real shell<->it-ticket navigation or cookie-based auth wired up in this repo so
 * far (see CLAUDE.md "Known pending item"). Add it once that flow actually exists;
 * writing a fake test against a flow that doesn't exist would be worse than no test.
 *
 * SCOPE: this is the module's "core READ action" test (list-display + a11y scan) - it
 * does NOT cover ticket creation (no write action exists yet in the UI). Was previously
 * misnamed "create-ticket.spec.ts", which implied write coverage that didn't exist (see
 * docs/audit/07-issues-and-recommendations.md, ISSUE-05) - renamed to match what it
 * actually tests. Add a real creation-flow E2E test once a creation UI exists, rather
 * than relying on this file's name to imply one.
 *
 * Mocks the backend API via page.route() (no real Laravel backend running in this
 * environment) - this is the Playwright-native equivalent of MSW used in the Vitest
 * component tests.
 */
test("loads and displays the ticket list from the API", async ({ page }) => {
  await page.route("**/tickets", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          id: 1,
          title: "Printer not working",
          priority: "high",
          status: "open",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ]),
    }),
  );

  // basePath is "/it-ticket" (see base-path.generated.js) - the app has no route at "/".
  await page.goto("/it-ticket");

  // No loading spinner ("status" role) to wait for anymore - app/page.tsx now
  // server-fetches an initial (here: empty, since there's no real backend in this
  // sandbox) fallback via @archetype/core/server's serverFetch(), so TicketList skips
  // its loading state entirely and renders directly; useGetTicketsQuery() then
  // replaces that with the route-mocked data below once it resolves client-side.
  await expect(page.getByText("Printer not working")).toBeVisible();

  // Accessibility regression gate (WCAG 2.1/2.2 AA) - this is the one automated check
  // that previously only ran as a one-off manual pass (see
  // audit-ui-ux-a11y-2026-11-27.md, repo archetype-intranet-new, 0 violations found at
  // the time). Wiring it into this already-existing critical-path test, rather than
  // adding a new test file, keeps the minimal-E2E policy (docs/HANDBOOK.md section 12
  // rule 2) intact while closing the gap: a future PR that regresses accessibility (e.g.
  // removing a role="alert"/role="status", adding outline-none) now fails CI instead of
  // silently passing.
  const accessibilityScanResults = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});
