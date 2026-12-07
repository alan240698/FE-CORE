import { describe, it, expect } from "vitest";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@archetype/test-utils";
import { setCredentials } from "@archetype/core";
import { UserStatus } from "./UserStatus";

// renderWithProviders always creates a real, empty store - it has no preloadedState
// mechanism (see its own doc comment: every other test in this codebase only ever
// needed the guest/empty state). This wrapper dispatches the SAME setCredentials
// action the real login flow will eventually use, in an effect right after mount, to
// exercise UserStatus's logged-in branch without inventing a 2nd, parallel way to seed
// auth state.
function LoggedInProbe() {
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(
      setCredentials({
        accessToken: "fake-token",
        user: {
          id: "1",
          email: "a@b.com",
          displayName: "Nguyen Van A",
          avatarUrl: null,
          timeZone: null,
        },
      }),
    );
  }, [dispatch]);
  return <UserStatus />;
}

describe("UserStatus", () => {
  it("shows the guest fallback when there is no logged-in user", () => {
    renderWithProviders(<UserStatus />);

    expect(screen.getByText(/Hello, Guest/)).toBeInTheDocument();
  });

  it("shows the user's name once credentials are set", async () => {
    renderWithProviders(<LoggedInProbe />);

    await waitFor(() => {
      expect(screen.getByText(/Hello, Nguyen Van A/)).toBeInTheDocument();
    });
  });
});
