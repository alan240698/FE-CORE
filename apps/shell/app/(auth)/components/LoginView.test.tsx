import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { useDispatch } from "react-redux";
import { setupServer } from "msw/node";
import { fireEvent, screen } from "@testing-library/react";
import { clearCredentials, setCredentials } from "@archetype/core";
import { renderWithProviders } from "@archetype/test-utils";
import { navigateAfterSignIn, startSsoSignIn } from "@archetype/core";
import { MOCK_VALID_PASSWORD, sessionHandlers } from "../../mocks/handlers";
import { LoginView } from "./LoginView";

// Leaving the page is a real browser navigation - mocked at the module the core hooks
// import it from, so the tests can assert WHERE the page would go.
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

/** Resolves the session the way `<SessionBootstrap/>` would, before the view renders. */
function WithSession({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(signedIn ? setCredentials({ accessToken: "t" }) : clearCredentials());
  }, [dispatch, signedIn]);
  return children;
}

describe("LoginView", () => {
  it("shows a status instead of a form while the session is still unknown", () => {
    renderWithProviders(<LoginView methods={["password"]} returnTo="/" />);

    expect(screen.getByRole("status")).toHaveTextContent("Checking your session");
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("leaves for returnTo right away when already signed in", async () => {
    renderWithProviders(
      <WithSession signedIn>
        <LoginView methods={["password"]} returnTo="/it-ticket" />
      </WithSession>,
    );

    await vi.waitFor(() => expect(navigateAfterSignIn).toHaveBeenCalledWith("/it-ticket"));
  });

  describe("password method", () => {
    function renderPasswordLogin() {
      renderWithProviders(
        <WithSession signedIn={false}>
          <LoginView methods={["password"]} returnTo="/it-ticket" />
        </WithSession>,
      );
    }

    async function submit(password: string) {
      fireEvent.change(await screen.findByLabelText("Email or username"), {
        target: { value: "a@archetype-group.com" },
      });
      fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
      fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    }

    it("signs in and leaves for returnTo", async () => {
      renderPasswordLogin();
      await submit(MOCK_VALID_PASSWORD);

      await vi.waitFor(() => expect(navigateAfterSignIn).toHaveBeenCalledWith("/it-ticket"));
    });

    it("shows the localized error on wrong credentials and stays on the page", async () => {
      renderPasswordLogin();
      await submit("wrong-password");

      expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect email or password.");
      expect(navigateAfterSignIn).not.toHaveBeenCalled();
    });

    it("uses the browser's own credential autofill hints", async () => {
      renderPasswordLogin();

      expect(await screen.findByLabelText("Email or username")).toHaveAttribute(
        "autocomplete",
        "username",
      );
      expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");
    });
  });

  describe("sso method", () => {
    it("shows only the SSO button and starts SSO with returnTo", async () => {
      renderWithProviders(
        <WithSession signedIn={false}>
          <LoginView methods={["sso"]} returnTo="/it-ticket" />
        </WithSession>,
      );

      const button = await screen.findByRole("button", { name: "Sign in with Microsoft" });
      expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();

      fireEvent.click(button);

      expect(startSsoSignIn).toHaveBeenCalledWith("/it-ticket");
    });
  });

  describe("both methods", () => {
    function renderBoth() {
      renderWithProviders(
        <WithSession signedIn={false}>
          <LoginView methods={["sso", "password"]} returnTo="/it-ticket" />
        </WithSession>,
      );
    }

    it("shows the SSO button, an 'or' divider and the password form, in that order", async () => {
      renderBoth();

      const ssoButton = await screen.findByRole("button", { name: "Sign in with Microsoft" });
      const divider = screen.getByRole("separator", { name: "or" });
      const passwordField = screen.getByLabelText("Password");

      expect(ssoButton.compareDocumentPosition(divider)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(divider.compareDocumentPosition(passwordField)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(screen.getByText(/Employees sign in with Microsoft/)).toBeInTheDocument();
    });

    it("doesn't focus the email field - it's not the only way in", async () => {
      renderBoth();

      expect(await screen.findByLabelText("Email or username")).not.toHaveFocus();
    });

    it("each method still works on its own", async () => {
      renderBoth();

      fireEvent.click(await screen.findByRole("button", { name: "Sign in with Microsoft" }));
      expect(startSsoSignIn).toHaveBeenCalledWith("/it-ticket");

      fireEvent.change(screen.getByLabelText("Email or username"), {
        target: { value: "a@archetype-group.com" },
      });
      fireEvent.change(screen.getByLabelText("Password"), {
        target: { value: MOCK_VALID_PASSWORD },
      });
      fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

      await vi.waitFor(() => expect(navigateAfterSignIn).toHaveBeenCalledWith("/it-ticket"));
    });
  });
});
