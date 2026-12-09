import { handleSessionRequest } from "@archetype/core/server";

// Session routes (login / sso-exchange / refresh / logout); logic in core's
// handleSessionRequest. Mounted only in the shell: it owns the origin root, so
// `/api/session/*` and its HttpOnly refresh cookie are shared by every zone.
export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  const { action } = await context.params;
  return handleSessionRequest(request, action);
}
