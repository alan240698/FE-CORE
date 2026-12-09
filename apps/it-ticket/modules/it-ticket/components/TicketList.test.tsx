import { describe, it, expect, vi, beforeAll, afterEach, afterAll } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { screen, waitFor, fireEvent } from "@testing-library/react";
import { renderWithProviders } from "@archetype/test-utils";
import { handlers } from "../mocks/handlers";
import { IT_TICKET_REDUCERS } from "../store/reducers";
import { TICKETS_PATH } from "../store/ticketApi";
import { TicketList } from "./TicketList";

// MSW mocks the network, not RTK Query internals (redux-mock-store can't drive RTK Query).
const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("TicketList", () => {
  it("renders the ticket list after it finishes loading from the API (via MSW)", async () => {
    renderWithProviders(<TicketList />, IT_TICKET_REDUCERS);

    expect(screen.getByRole("status")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Printer not working/)).toBeInTheDocument();
    });

    expect(screen.getByText(/Cannot connect to the VPN/)).toBeInTheDocument();
  });

  it("shows when each ticket was created, through the shared date formatter", async () => {
    renderWithProviders(<TicketList />, IT_TICKET_REDUCERS);

    // renderWithProviders formats in TEST_TIME_ZONE (UTC) with the "dateTime" preset.
    const created = await screen.findByText("1 Jan 2026, 00:00");

    expect(screen.getByRole("columnheader", { name: "Created" })).toBeInTheDocument();
    expect(created.tagName).toBe("TIME");
    expect(created).toHaveAttribute("datetime", "2026-01-01T00:00:00.000Z");
  });

  // ticketSlice's statusFilter needs a real consumer.
  it("filters the list by status when a status is selected", async () => {
    renderWithProviders(<TicketList />, IT_TICKET_REDUCERS);

    await waitFor(() => {
      expect(screen.getByText(/Printer not working/)).toBeInTheDocument();
    });
    expect(screen.getByText(/Cannot connect to the VPN/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "open" } });

    expect(screen.getByText(/Printer not working/)).toBeInTheDocument();
    expect(screen.queryByText(/Cannot connect to the VPN/)).not.toBeInTheDocument();
  });

  // Exercises featureFlags.ts end to end.
  it("hides the status filter entirely when its feature flag is off", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_TICKET_STATUS_FILTER", "false");

    renderWithProviders(<TicketList />, IT_TICKET_REDUCERS);

    await waitFor(() => {
      expect(screen.getByText(/Printer not working/)).toBeInTheDocument();
    });

    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    // The flag only hides the control; fetched data is unchanged.
    expect(screen.getByText(/Cannot connect to the VPN/)).toBeInTheDocument();

    vi.unstubAllEnvs();
  });

  it("shows an error message when the ticket request fails", async () => {
    server.use(http.get(`*${TICKETS_PATH}`, () => HttpResponse.error()));

    renderWithProviders(<TicketList />, IT_TICKET_REDUCERS);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
    });
  });

  // Empty is its own state, not a blank table.
  it("shows an empty-state message when the backend returns 0 tickets", async () => {
    server.use(http.get(`*${TICKETS_PATH}`, () => HttpResponse.json([])));

    renderWithProviders(<TicketList />, IT_TICKET_REDUCERS);

    await waitFor(() => {
      expect(screen.getByText("No tickets")).toBeInTheDocument();
    });
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("tells the user they have no access when the API answers 403", async () => {
    server.use(http.get(`*${TICKETS_PATH}`, () => new HttpResponse(null, { status: 403 })));

    renderWithProviders(<TicketList />, IT_TICKET_REDUCERS);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("You don't have access to IT Ticket");
    });
  });

  it("shows the error instead of the server-rendered placeholder when the query fails", async () => {
    server.use(http.get(`*${TICKETS_PATH}`, () => new HttpResponse(null, { status: 503 })));

    renderWithProviders(<TicketList initialTickets={[]} />, IT_TICKET_REDUCERS);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Could not load");
    });
    expect(screen.queryByText("No tickets")).not.toBeInTheDocument();
  });
});
