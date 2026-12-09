import { http, HttpResponse } from "msw";
import type { Ticket } from "../types/ticket";

const mockTickets: Ticket[] = [
  {
    id: 1,
    title: "Printer not working",
    priority: "high",
    status: "open",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: 2,
    title: "Cannot connect to the VPN",
    priority: "urgent",
    status: "in_progress",
    createdAt: "2026-01-02T00:00:00.000Z",
  },
];

export const handlers = [http.get("*/tickets", () => HttpResponse.json(mockTickets))];
