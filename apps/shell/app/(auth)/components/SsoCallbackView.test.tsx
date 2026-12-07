import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { setupServer } from "msw/node";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@archetype/test-utils";
import { navigateAfterSignIn } from "@archetype/core";
import { MOCK_VALID_SSO_CODE, sessionHandlers } from "../../mocks/handlers";
import { SsoCallbackView } from "./SsoCallbackView";

vi.mock("@archetype/core/auth/signInNavigation", () => ({
  navigateAfterSignIn: vi.fn(),
  startSsoSignIn: vi.fn(),
}));

const server = setupServer(...sessionHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => {
  server.resetHandlers();
  vi.clearAllMocks();
});
afterAll(() => server.close());

describe("SsoCallbackView", () => {
  it("finishes the sign-in and leaves for returnTo", async () => {
    renderWithProviders(<SsoCallbackView code={MOCK_VALID_SSO_CODE} returnTo="/it-ticket" />);

    expect(screen.getByRole("status")).toHaveTextContent("Signing you in");
    await vi.waitFor(() => expect(navigateAfterSignIn).toHaveBeenCalledWith("/it-ticket"));
  });

  it("explains an expired or reused code and links back to sign-in, keeping returnTo", async () => {
    renderWithProviders(<SsoCallbackView code="already-used" returnTo="/it-ticket" />);

    expect(await screen.findByRole("alert")).toHaveTextContent("expired or was already used");
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute(
      "href",
      "/login?returnTo=%2Fit-ticket",
    );
    expect(navigateAfterSignIn).not.toHaveBeenCalled();
  });

  it("explains a missing code without calling the backend", () => {
    renderWithProviders(<SsoCallbackView code={null} returnTo="/" />);

    expect(screen.getByRole("alert")).toHaveTextContent("incomplete");
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/login");
  });
});
