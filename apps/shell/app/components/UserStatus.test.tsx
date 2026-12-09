import { describe, it, expect } from "vitest";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@archetype/test-utils";
import { setCredentials } from "@archetype/core";
import { UserStatus } from "./UserStatus";

// renderWithProviders has no preloadedState, so seed auth with the real
// setCredentials action after mount.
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
