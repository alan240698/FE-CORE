import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import { screen, waitFor } from "@testing-library/react";
import { renderWithProviders } from "@archetype/test-utils";
import { handlers } from "../mocks/handlers";
import { Nav } from "./Nav";

// Exercises useGetMenuQuery (packages/core/menu/useMenu.ts) with a real consumer.
const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("Nav", () => {
  it("renders menu links after loading from the API (via MSW)", async () => {
    renderWithProviders(<Nav />);

    expect(screen.getByRole("status")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("link", { name: "IT Ticket" })).toHaveAttribute("href", "/it-ticket");
    });

    expect(screen.getByRole("link", { name: "HRM" })).toHaveAttribute("href", "/hrm");
  });

  it("shows an error message when the menu request fails", async () => {
    server.use(http.get("*/me/menu", () => HttpResponse.error()));

    renderWithProviders(<Nav />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Could not load the menu");
    });
  });

  it("says nothing is granted (not an error) when the menu answers 403", async () => {
    server.use(http.get("*/me/menu", () => new HttpResponse(null, { status: 403 })));

    renderWithProviders(<Nav />);

    await waitFor(() => {
      expect(screen.getByText("No module has been granted yet")).toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
