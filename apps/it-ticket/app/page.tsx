import { z } from "zod";
import { Button, PageHeader } from "@archetype/shared";
import { getRequestLocale, serverFetch } from "@archetype/core/server";
import { pickMessages } from "@archetype/i18n";
import { TicketList, TICKETS_PATH, TicketSchema } from "@/modules/it-ticket";
import type { Ticket } from "@/modules/it-ticket";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

/**
 * Server Component - fetches the initial ticket list so the first HTML response
 * already has real data in it, instead of a blank shell that waits for
 * useGetTicketsQuery() to run client-side after hydration (see
 * audit-nextjs-core-principal-architect-2026-11-26.md, finding PERF-1).
 *
 * Calling serverFetch() (which reads cookies()) makes this route dynamic - the
 * correct trade-off for a per-user ticket list, not a regression; see
 * packages/core/api-client/serverFetch.ts's doc comment.
 */
// Declared up front so `next build` doesn't attempt a static render first and log a
// "couldn't be rendered statically" error for every build - it was always going to be
// dynamic anyway (see above), this just skips the failed attempt.
export const dynamic = "force-dynamic";

export default async function Page() {
  // Parallel, not sequential - fetching the ticket list and reading the locale cookie
  // are completely independent, so there's no reason for one to wait on the other
  // (a real waterfall found by a performance audit: the ticket fetch alone measured
  // ~4.4s in that audit, and it was blocking the locale read too).
  const [initialTickets, locale] = await Promise.all([
    serverFetch<Ticket[]>(TICKETS_PATH, [], z.array(TicketSchema)),
    getRequestLocale(),
  ]);
  const t = pickMessages(locale, { en, vi });

  return (
    <main className="flex flex-1 flex-col gap-6 p-6 sm:p-10 lg:p-16">
      <PageHeader
        title={t.heading}
        action={
          <Button variant="primary" size="md">
            {t.newTicketButton}
          </Button>
        }
      />
      <TicketList initialTickets={initialTickets} />
    </main>
  );
}
