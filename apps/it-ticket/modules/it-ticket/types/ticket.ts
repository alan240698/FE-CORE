import { z } from "zod";
import { InstantSchema } from "@archetype/core";

// Zod schemas are the source of truth; types are z.infer so they match runtime validation.
export const TicketPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const TicketStatusSchema = z.enum(["open", "in_progress", "resolved", "closed"]);

export const TicketSchema = z.object({
  id: z.number(),
  title: z.string(),
  priority: TicketPrioritySchema,
  status: TicketStatusSchema,
  // RFC 3339 with a zone, not bare z.string(): an Invalid Date would make isOverdue()
  // silently return false.
  createdAt: InstantSchema,
});

export type TicketPriority = z.infer<typeof TicketPrioritySchema>;
export type TicketStatus = z.infer<typeof TicketStatusSchema>;
export type Ticket = z.infer<typeof TicketSchema>;
