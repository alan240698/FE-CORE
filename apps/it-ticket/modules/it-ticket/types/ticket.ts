import { z } from "zod";
import { InstantSchema } from "@archetype/core";

// Schema is the SSOT, same pattern as environments.config.ts/feature-flags.config.ts -
// types are z.infer, not hand-written separately, so they can never drift from what is
// actually validated at runtime (see engineering-standards-audit-2026-11-26.md, finding
// TS-NEW-1: API responses from Laravel were only `as T` cast, never runtime-checked).
export const TicketPrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const TicketStatusSchema = z.enum(["open", "in_progress", "resolved", "closed"]);

export const TicketSchema = z.object({
  id: z.number(),
  title: z.string(),
  priority: TicketPrioritySchema,
  status: TicketStatusSchema,
  // The shared instant schema (RFC 3339 WITH a zone - "Z" or "+00:00", both of which
  // the backend sends), not bare `z.string()`: a malformed or zone-less value fails
  // validation instead of silently producing an `Invalid Date` that
  // `getSlaDeadline()`/`isOverdue()` would misread as "not overdue" (Invalid Date
  // comparisons are always `false`) - see audit-deep-codebase-2026-11-27.md.
  createdAt: InstantSchema,
});

export type TicketPriority = z.infer<typeof TicketPrioritySchema>;
export type TicketStatus = z.infer<typeof TicketStatusSchema>;
export type Ticket = z.infer<typeof TicketSchema>;
