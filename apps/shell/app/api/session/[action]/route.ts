import { handleSessionRequest } from "@archetype/core/server";

// The session route handlers (login / sso-exchange / refresh / logout) - all logic lives
// in @archetype/core's `handleSessionRequest` (see packages/core/auth/sessionContract.ts
// for the architecture). Mounted ONLY here, in the shell: the shell owns the origin's
// root, so `/api/session/*` is the same URL from every zone (it-ticket's `/it-ticket`
// basePath never applies to it), and the HttpOnly refresh cookie it sets covers them all.
export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  return handleSessionRequest(request, action);
}
