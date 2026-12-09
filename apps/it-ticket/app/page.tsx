import { z } from "zod";
import { Button, PageHeader } from "@archetype/shared";
import { getRequestLocale, serverFetch } from "@archetype/core/server";
import { pickMessages } from "@archetype/i18n";
import { TicketList, TICKETS_PATH, TicketSchema } from "@/modules/it-ticket";
import type { Ticket } from "@/modules/it-ticket";
import { en } from "./messages/en";
import { vi } from "./messages/vi";

/**
 * Server Component - fetches the initial ticket list as the signed-in user, so the
 * first HTML already has real data; useGetTicketsQuery() takes over client-side.
 */
// Per-user data: always rendered per request.
export const dynamic = "force-dynamic";

export default async function Page() {
  // Independent - fetched in parallel.
  const [initialTickets, locale] = await Promise.all([
    serverFetch<Ticket[]>(TICKETS_PATH, { schema: z.array(TicketSchema), fallback: [] }),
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
