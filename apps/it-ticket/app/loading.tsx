import { vi } from "./messages/vi";

/**
 * Next.js App Router's loading convention (app/loading.tsx) - shown while this route
 * segment (page.tsx, including its `await serverFetch()`) is still resolving.
 *
 * Found during the Principal Architect audit (2026-11-30, repo archetype-intranet-new,
 * finding HC-6 / section 6.4): this route is dynamic (cookies()-dependent) and its
 * TTFB depends entirely on the backend's response time, with 0 upper bound today (see
 * packages/core/api-client/serverFetch.ts - timeout fix tracked separately in
 * Shared/010, waiting on backend SLA). Before this file existed, a slow backend meant
 * the user saw nothing at all (blank tab / stale previous page) for however long the
 * fetch took - this gives them an immediate loading state instead, independent of
 * whether/when the timeout itself gets added.
 */
export default function Loading() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-16">
      <p role="status">{vi.pageLoading}</p>
    </main>
  );
}
