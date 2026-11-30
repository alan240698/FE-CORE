// Health check for Docker Swarm - ONLY reports liveness, does NOT call any
// database/API (see trien-khai-docker-swarm-cho-fe.md section 3 - liveness should not
// depend on other systems).
//
// `version` is read from a RUNTIME env var (not build-time/NEXT_PUBLIC_*, since this
// route runs server-side on every request, not in the client bundle) - this repo's own
// build/CI never sets it, because the real Docker image build pipeline lives entirely
// outside archetype-frontend (see Shared/009, repo archetype-intranet-new: the
// `IMAGE_TAG` used to deploy is set by a process this repo has no visibility into).
// This field exists so that WHICHEVER pipeline builds the real image can set
// RELEASE_SHA (e.g. to the same git SHA it uses for IMAGE_TAG) and make "which commit
// is actually running in production" answerable from inside the running Docker instance
// itself, instead of only from deploy logs. Defaults to "unknown" until that pipeline sets it -
// this is a capability the route provides, not a claim that it's populated today.
export async function GET() {
  return Response.json(
    { status: "ok", version: process.env.RELEASE_SHA ?? "unknown" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
