import { test, expect } from "@playwright/test";
import type { BrowserContext, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Critical paths: the sign-in redirect and the ticket list (+ an a11y scan). E2E stays
 * minimal (docs/HANDBOOK.md). The backend is mocked with page.route() (Playwright's
 * equivalent of MSW); the session is a refresh cookie + a mocked session route.
 */

const SESSION = {
  accessToken: "e2e-access-token",
  user: {
    id: "1",
    email: "e2e@example.com",
    displayName: "E2E User",
    avatarUrl: null,
    timeZone: null,
  },
  permissions: [],
  role: "staff",
  loginMethod: "password",
};

/** A signed-in browser: the refresh cookie the proxy checks (dev name, no __Host-) plus
 * the session route and menu the client calls. */
async function signIn(context: BrowserContext, page: Page, baseURL: string) {
  await context.addCookies([{ name: "archetype-rt", value: "e2e", url: baseURL }]);
  await page.route("**/api/session/refresh", (route) => route.fulfill({ json: SESSION }));
  await page.route("**/me/menu", (route) =>
    route.fulfill({ json: [{ label: "IT Ticket", path: "/it-ticket" }] }),
  );
}

test("sends an anonymous visitor to the login page, keeping where they were going", async ({
  page,
}) => {
  const response = await page.request.get("/it-ticket", { maxRedirects: 0 });

  expect(response.status()).toBe(307);
  expect(response.headers().location).toMatch(/\/login\?returnTo=%2Fit-ticket$/);
});

test("loads and displays the ticket list from the API", async ({ context, page, baseURL }) => {
  await signIn(context, page, baseURL ?? "");
  await page.route("**/tickets", (route) =>
    route.fulfill({
      json: [
        {
          id: 1,
          title: "Printer not working",
          priority: "high",
          status: "open",
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    }),
  );

  // basePath is "/it-ticket"; there is no route at "/".
  await page.goto("/it-ticket");

  await expect(page.getByText("Printer not working")).toBeVisible();
  await expect(page.getByText("E2E User")).toBeVisible();

  // WCAG 2.1 AA gate: an a11y regression fails CI.
  const accessibilityScanResults = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});
