import { describe, it, expect, beforeAll, beforeEach, afterAll, afterEach, vi } from "vitest";
import { setupServer } from "msw/node";
import { screen } from "@testing-library/react";
import { mockBrowserNavigation, renderWithProviders } from "@archetype/test-utils";
import type { BrowserNavigationMock } from "@archetype/test-utils";
import { MOCK_VALID_SSO_CODE, sessionHandlers } from "../../mocks/handlers";
import { SsoCallbackView } from "./SsoCallbackView";

const server = setupServer(...sessionHandlers);

// Leaving the page is a real browser navigation - asserted on a mocked window.location.
let navigation: BrowserNavigationMock;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  navigation = mockBrowserNavigation();
});
afterEach(() => {
  server.resetHandlers();
  vi.unstubAllGlobals();
});
afterAll(() => server.close());

describe("SsoCallbackView", () => {
  it("finishes the sign-in and leaves for returnTo", async () => {
    renderWithProviders(<SsoCallbackView code={MOCK_VALID_SSO_CODE} returnTo="/it-ticket" />);

    expect(screen.getByRole("status")).toHaveTextContent("Signing you in");
    await vi.waitFor(() => expect(navigation.replace).toHaveBeenCalledWith("/it-ticket"));
  });

  it("explains an expired or reused code and links back to sign-in, keeping returnTo", async () => {
    renderWithProviders(<SsoCallbackView code="already-used" returnTo="/it-ticket" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("expired or was already used");
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute(
      "href",
      "/login?returnTo=%2Fit-ticket",
    );
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it("explains a missing code without calling the backend", () => {
    renderWithProviders(<SsoCallbackView code={null} returnTo="/" />);

    expect(screen.getByRole("alert")).toHaveTextContent("incomplete");
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
  });
});
