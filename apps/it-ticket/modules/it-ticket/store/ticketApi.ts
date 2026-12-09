import { z } from "zod";
import { baseApi, parseApiResponse } from "@archetype/core";
import { TicketSchema } from "../types/ticket";
import type { Ticket } from "../types/ticket";

// Single source for the "/tickets" path; also used by app/page.tsx's serverFetch().
export const TICKETS_PATH = "/tickets";

/** Injected into core's baseApi (RTK Query code-splitting); no own createApi(). */
const ticketApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getTickets: builder.query<Ticket[], void>({
      query: () => TICKETS_PATH,
      // Validate at runtime; a parse failure becomes `isError`. parseApiResponse logs
      // the reason before rethrowing.
      transformResponse: (raw) => parseApiResponse(z.array(TicketSchema), raw, "getTickets"),
    }),
    // No consumer yet; wire up with a ticket-detail page, or remove.
    getTicket: builder.query<Ticket, number>({
      query: (id) => `${TICKETS_PATH}/${id}`,
      transformResponse: (raw) => parseApiResponse(TicketSchema, raw, "getTicket"),
    }),
  }),
});

export const { useGetTicketsQuery, useGetTicketQuery } = ticketApi;
