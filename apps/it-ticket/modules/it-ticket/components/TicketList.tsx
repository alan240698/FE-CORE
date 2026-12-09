"use client";

import { z } from "zod";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@archetype/shared";
import { FormattedInstant, getApiErrorKind } from "@archetype/core";
import type { ApiErrorKind } from "@archetype/core";
import { pickMessages, useLocale } from "@archetype/i18n";
import { useGetTicketsQuery } from "../store/ticketApi";
import { setStatusFilter } from "../store/ticketSlice";
import { useAppSelector, useAppDispatch } from "../store/hooks";
import { isOverdue } from "../domain/ticketRules";
import { isTicketStatusFilterEnabled } from "../featureFlags";
import { en } from "../messages/en";
import { vi } from "../messages/vi";
import { TicketStatusSchema } from "../types/ticket";
import type { Ticket } from "../types/ticket";

const StatusFilterSchema = z.enum(["all", ...TicketStatusSchema.options]);
type StatusFilter = z.infer<typeof StatusFilterSchema>;

type MessageKey = keyof typeof en;

/** Display label of each filter value - every API status plus the UI-only "all". */
const STATUS_LABEL_KEYS: Record<StatusFilter, MessageKey> = {
  all: "statusAll",
  open: "statusOpen",
  in_progress: "statusInProgress",
  resolved: "statusResolved",
  closed: "statusClosed",
};

/** What to tell the user when the list can't load: no access is its own message. */
const LOAD_ERROR_KEYS: Record<ApiErrorKind, MessageKey> = {
  forbidden: "noAccess",
  unauthorized: "loadError",
  notFound: "loadError",
  unavailable: "loadError",
  unknown: "loadError",
};

export interface TicketListProps {
  /** Server-fetched data (app/page.tsx) shown instead of a spinner while the query
   * loads; omit for the plain loading/error states. */
  initialTickets?: Ticket[];
}

export function TicketList({ initialTickets }: TicketListProps = {}) {
  const { data, error, isLoading, isError } = useGetTicketsQuery();
  const statusFilter = useAppSelector((state) => state.ticket.statusFilter);
  const dispatch = useAppDispatch();
  const { locale } = useLocale();
  const t = pickMessages(locale, { en, vi });

  if (isLoading && !initialTickets) return <p role="status">{t.loading}</p>;
  // An error wins over the server-rendered list: that list is only a placeholder.
  if (isError && !data) return <p role="alert">{t[LOAD_ERROR_KEYS[getApiErrorKind(error)]]}</p>;

  const filterEnabled = isTicketStatusFilterEnabled();
  const tickets = (data ?? initialTickets ?? []).filter(
    (ticket) => !filterEnabled || statusFilter === "all" || ticket.status === statusFilter,
  );

  return (
    <div className="flex flex-col gap-3">
      {filterEnabled && (
        <label className="flex items-center gap-2 text-sm">
          {t.filterLabel}
          <select
            value={statusFilter}
            onChange={(e) => {
              const next = StatusFilterSchema.safeParse(e.target.value);
              if (next.success) dispatch(setStatusFilter(next.data));
            }}
            className="border-neutral-200 rounded border px-2 py-1"
          >
            {StatusFilterSchema.options.map((status) => (
              <option key={status} value={status}>
                {t[STATUS_LABEL_KEYS[status]]}
              </option>
            ))}
          </select>
        </label>
      )}

      {tickets.length === 0 ? (
        <p>{t.emptyList}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.columnTitle}</TableHead>
              <TableHead>{t.columnStatus}</TableHead>
              <TableHead>{t.columnCreated}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {tickets.map((ticket) => {
              const overdue = isOverdue(ticket);
              return (
                <TableRow key={ticket.id} data-overdue={overdue}>
                  <TableCell>
                    {ticket.title}
                    {overdue ? t.overdueSuffix : ""}
                  </TableCell>
                  <TableCell>{t[STATUS_LABEL_KEYS[ticket.status]]}</TableCell>
                  <TableCell>
                    <FormattedInstant value={ticket.createdAt} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
